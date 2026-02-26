import React, { useCallback, useState } from 'react';
import { Upload, File as FileIcon, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface FileUploaderProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  label?: string;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ 
  onFilesSelected, 
  accept = ".pdf", 
  multiple = true,
  label = "Click or drag files to upload"
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const newFiles = multiple ? [...selectedFiles, ...files] : [files[0]];
      setSelectedFiles(newFiles);
      onFilesSelected(newFiles);
    }
  }, [multiple, selectedFiles, onFilesSelected]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      const newFiles = multiple ? [...selectedFiles, ...files] : [files[0]];
      setSelectedFiles(newFiles);
      onFilesSelected(newFiles);
    }
  }, [multiple, selectedFiles, onFilesSelected]);

  const removeFile = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    onFilesSelected(newFiles);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative border-4 border-dashed rounded-[3rem] p-16 transition-all duration-300 flex flex-col items-center justify-center text-center cursor-pointer group",
          isDragging ? "border-blue-600 bg-blue-50" : "border-gray-100 hover:border-blue-200 bg-gray-50/30"
        )}
        onClick={() => document.getElementById('file-input')?.click()}
      >
        <input
          id="file-input"
          type="file"
          className="hidden"
          accept={accept}
          multiple={multiple}
          onChange={handleFileInput}
        />
        <div className="p-6 rounded-[2rem] bg-white shadow-xl group-hover:scale-110 transition-transform mb-6">
          <Upload className="w-10 h-10 text-blue-600" />
        </div>
        <p className="text-2xl font-black text-gray-900 tracking-tight">{label}</p>
        <p className="text-sm font-bold text-gray-400 mt-2 uppercase tracking-widest">Supported: {accept}</p>
      </div>

      {selectedFiles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {selectedFiles.map((file, index) => (
            <div key={index} className="flex items-center justify-between p-5 bg-white border-2 border-gray-50 rounded-[2rem] shadow-lg">
              <div className="flex items-center space-x-4 overflow-hidden">
                <div className="p-2 bg-blue-50 rounded-xl">
                  <FileIcon className="w-6 h-6 text-blue-600 shrink-0" />
                </div>
                <span className="text-sm font-bold text-gray-700 truncate">{file.name}</span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                className="p-2 bg-red-50 hover:bg-red-100 rounded-xl transition-colors"
              >
                <X className="w-5 h-5 text-red-500" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
