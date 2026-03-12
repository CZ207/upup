import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Trash2 } from 'lucide-react';
import { ImageItem } from '../utils/ffmpeg';

interface SortableImageItemProps {
  image: ImageItem;
  index: number;
  onRemove: (id: string) => void;
}

export const SortableImageItem: React.FC<SortableImageItemProps> = ({ image, index, onRemove }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: image.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative flex flex-col items-center p-2 bg-white rounded-xl shadow-sm border border-gray-200 group ${
        isDragging ? 'opacity-50 scale-105 shadow-md' : ''
      }`}
    >
      <div className="absolute top-2 left-2 z-10 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
        {index + 1}
      </div>
      
      <button
        onClick={() => onRemove(image.id)}
        className="absolute top-2 right-2 z-10 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
      >
        <Trash2 className="w-4 h-4" />
      </button>

      <div
        {...attributes}
        {...listeners}
        className="w-full aspect-square overflow-hidden rounded-lg cursor-grab active:cursor-grabbing mb-2"
      >
        <img
          src={image.previewUrl}
          alt={`Upload ${index + 1}`}
          className="w-full h-full object-cover pointer-events-none"
        />
      </div>
      
      <div
        {...attributes}
        {...listeners}
        className="flex items-center justify-center w-full py-1 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="w-5 h-5" />
      </div>
    </div>
  );
};
