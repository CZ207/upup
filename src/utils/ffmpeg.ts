import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import coreURL from '../../node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js?url';
import wasmURL from '../../node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm?url';

let ffmpeg: FFmpeg | null = null;

export type ImageItem = {
  id: string;
  file: File;
  previewUrl: string;
};

export const generateVideo = async (
  images: ImageItem[],
  bgm: File | null,
  aspectRatio: '16:9' | '9:16',
  onProgress: (progress: number) => void
): Promise<string> => {
  if (!ffmpeg) {
    ffmpeg = new FFmpeg();
    ffmpeg.on('progress', ({ progress }) => {
      // progress is a ratio from 0 to 1
      const p = Math.max(0, Math.min(1, progress));
      onProgress(Math.round(p * 100));
    });
    
    // Convert local URLs to Blob URLs to avoid cross-origin or worker importScripts issues.
    await ffmpeg.load({
      coreURL: await toBlobURL(coreURL, 'text/javascript'),
      wasmURL: await toBlobURL(wasmURL, 'application/wasm'),
    });
  }

  const width = aspectRatio === '16:9' ? 1920 : 1080;
  const height = aspectRatio === '16:9' ? 1080 : 1920;

  // 1. Process images to canvas and save to FFmpeg FS
  for (let i = 0; i < images.length; i++) {
    const imgElement = new Image();
    imgElement.src = images[i].previewUrl;
    await new Promise((resolve, reject) => {
      imgElement.onload = resolve;
      imgElement.onerror = reject;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get canvas context');

    // Draw black background
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, width, height);

    // Draw image scaled to fit (contain)
    const scale = Math.min(width / imgElement.width, height / imgElement.height);
    const w = imgElement.width * scale;
    const h = imgElement.height * scale;
    const x = (width - w) / 2;
    const y = (height - h) / 2;

    ctx.drawImage(imgElement, x, y, w, h);

    // Convert to blob
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', 0.95);
    });

    if (blob) {
      const arrayBuffer = await blob.arrayBuffer();
      const fileName = `frame${String(i + 1).padStart(2, '0')}.jpg`;
      await ffmpeg.writeFile(fileName, new Uint8Array(arrayBuffer));
    }
  }

  // 2. Process audio
  let audioExt = 'mp3';
  if (bgm) {
    audioExt = bgm.name.split('.').pop() || 'mp3';
    const audioBuffer = await bgm.arrayBuffer();
    await ffmpeg.writeFile(`bgm.${audioExt}`, new Uint8Array(audioBuffer));
  }

  // 3. Run FFmpeg
  const framerate = `${images.length}/120`;

  const args = [
    '-framerate', framerate,
    '-start_number', '1',
    '-i', 'frame%02d.jpg'
  ];

  if (bgm) {
    args.push('-stream_loop', '-1', '-i', `bgm.${audioExt}`);
  }

  args.push(
    '-c:v', 'libx264',
    '-r', '30',
    '-pix_fmt', 'yuv420p'
  );

  if (bgm) {
    args.push('-c:a', 'aac');
  }

  args.push('-t', '120', '-y', 'output.mp4');

  await ffmpeg.exec(args);

  // 4. Read output
  const data = await ffmpeg.readFile('output.mp4');
  const videoBlob = new Blob([data], { type: 'video/mp4' });
  const videoUrl = URL.createObjectURL(videoBlob);

  // Cleanup FS
  for (let i = 0; i < images.length; i++) {
    const fileName = `frame${String(i + 1).padStart(2, '0')}.jpg`;
    await ffmpeg.deleteFile(fileName);
  }
  if (bgm) {
    await ffmpeg.deleteFile(`bgm.${audioExt}`);
  }
  await ffmpeg.deleteFile('output.mp4');

  return videoUrl;
};
