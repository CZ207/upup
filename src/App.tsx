/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { Upload, Music, Video, RefreshCw, Download, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { ImageItem, generateVideo } from './utils/ffmpeg';
import { SortableImageItem } from './components/SortableImageItem';

export default function App() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [bgm, setBgm] = useState<File | null>(null);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files) as File[];
      const newImages = newFiles.map((file) => ({
        id: Math.random().toString(36).substring(7),
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      
      setImages((prev) => {
        const combined = [...prev, ...newImages];
        if (combined.length > 12) {
          setError('Maximum 12 images allowed. Only the first 12 were kept.');
          return combined.slice(0, 12);
        }
        setError(null);
        return combined;
      });
    }
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setImages((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleBgmUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setBgm(e.target.files[0]);
    }
  };

  const handleGenerate = async () => {
    if (images.length === 0) {
      setError('Please upload at least 1 image.');
      return;
    }
    if (images.length !== 12) {
      setError('Please upload exactly 12 images for the best result.');
      // We still allow it to proceed, but warn the user.
    }

    setIsGenerating(true);
    setProgress(0);
    setError(null);
    setVideoUrl(null);

    try {
      const url = await generateVideo(images, bgm, aspectRatio, (p) => {
        setProgress(p);
      });
      setVideoUrl(url);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during video generation.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans p-6 md:p-12">
      <div className="max-w-5xl mx-auto space-y-8">
        
        <header className="text-center space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900">
            Image to Video Maker
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Upload exactly 12 images to create a 2-minute video slideshow. 
            Images are automatically scaled to fit the frame without losing clarity.
          </p>
        </header>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Aspect Ratio */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">
                1. Aspect Ratio
              </h3>
              <div className="flex space-x-4">
                <button
                  onClick={() => setAspectRatio('16:9')}
                  className={`flex-1 py-3 px-4 rounded-xl border-2 transition-all ${
                    aspectRatio === '16:9'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-medium'
                      : 'border-gray-200 hover:border-gray-300 text-gray-600'
                  }`}
                >
                  16:9 (Landscape)
                </button>
                <button
                  onClick={() => setAspectRatio('9:16')}
                  className={`flex-1 py-3 px-4 rounded-xl border-2 transition-all ${
                    aspectRatio === '9:16'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-medium'
                      : 'border-gray-200 hover:border-gray-300 text-gray-600'
                  }`}
                >
                  9:16 (Portrait)
                </button>
              </div>
            </div>

            {/* Audio Upload */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4 flex items-center justify-between">
                <span>2. Background Music</span>
                <span className="text-xs font-normal text-gray-400 bg-gray-100 px-2 py-1 rounded-full">Optional</span>
              </h3>
              
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Music className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">
                    {bgm ? bgm.name : 'Click to upload audio'}
                  </p>
                </div>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={handleBgmUpload}
                />
              </label>
              {bgm && (
                <button
                  onClick={() => setBgm(null)}
                  className="mt-3 text-sm text-red-600 hover:text-red-700 font-medium w-full text-center"
                >
                  Remove Audio
                </button>
              )}
            </div>

            {/* Generate Button */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">
                3. Generate
              </h3>
              <button
                onClick={handleGenerate}
                disabled={isGenerating || images.length === 0}
                className={`w-full py-4 px-6 rounded-xl text-white font-medium flex items-center justify-center space-x-2 transition-all ${
                  isGenerating || images.length === 0
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-md hover:shadow-lg'
                }`}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Processing ({progress}%)</span>
                  </>
                ) : (
                  <>
                    <Video className="w-5 h-5" />
                    <span>Create 2-Min Video</span>
                  </>
                )}
              </button>
              
              {isGenerating && (
                <div className="mt-4 w-full bg-gray-200 rounded-full h-2.5">
                  <div
                    className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Images & Result */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Image Upload Area */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
                  Images ({images.length}/12)
                </h3>
                <label className="cursor-pointer inline-flex items-center space-x-2 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg hover:bg-indigo-100 transition-colors font-medium text-sm">
                  <Upload className="w-4 h-4" />
                  <span>Upload Images</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                </label>
              </div>

              {images.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                  <ImageIcon className="w-12 h-12 text-gray-400 mb-4" />
                  <p className="text-gray-500 text-center max-w-sm">
                    Upload up to 12 images. You can drag and drop them to reorder once uploaded.
                  </p>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={images.map((img) => img.id)}
                    strategy={rectSortingStrategy}
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {images.map((image, index) => (
                        <SortableImageItem
                          key={image.id}
                          image={image}
                          index={index}
                          onRemove={handleRemoveImage}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>

            {/* Video Result */}
            {videoUrl && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4 flex items-center justify-between">
                  <span>Result</span>
                  <a
                    href={videoUrl}
                    download="slideshow.mp4"
                    className="inline-flex items-center space-x-2 text-indigo-600 hover:text-indigo-700 font-medium text-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download MP4</span>
                  </a>
                </h3>
                <div className={`relative w-full bg-black rounded-xl overflow-hidden ${aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[9/16] max-w-sm mx-auto'}`}>
                  <video
                    src={videoUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

