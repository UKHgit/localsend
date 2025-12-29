import React, { useState, useRef, useCallback } from 'react';
import { Upload, FileText } from 'lucide-react';

interface DropZoneProps {
  onDrop: (files: FileList) => void;
  disabled?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({ onDrop, disabled = false }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (disabled) return;
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDrop(e.dataTransfer.files);
      e.dataTransfer.clearData();
    }
  }, [onDrop, disabled]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onDrop(e.target.files);
    }
  };

  return (
    <div 
      className={`border-2 border-dashed rounded-xl p-8 text-center transition-all
        ${disabled 
          ? 'border-gray-300 bg-gray-100 cursor-not-allowed' 
          : isDragging 
            ? 'border-indigo-500 bg-indigo-50' 
            : 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer'
        }`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => !disabled && fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileInput}
        className="hidden"
        disabled={disabled}
      />
      
      <div className="flex flex-col items-center justify-center">
        <Upload className={`w-12 h-12 mb-3 ${disabled ? 'text-gray-400' : 'text-indigo-500'}`} />
        <h3 className={`text-lg font-medium mb-1 ${disabled ? 'text-gray-500' : 'text-gray-700'}`}>
          {disabled ? 'Waiting for connection...' : 'Drag & drop files here'}
        </h3>
        <p className={`text-sm ${disabled ? 'text-gray-400' : 'text-gray-500'}`}>
          {disabled ? 'Connect to another device to enable transfers' : 'or click to browse'}
        </p>
        
        {!disabled && (
          <div className="mt-4 flex items-center text-indigo-600 text-sm font-medium">
            <FileText className="w-4 h-4 mr-1" />
            <span>Any file type supported</span>
          </div>
        )}
      </div>
    </div>
  );
};