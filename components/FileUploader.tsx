import React from 'react';
import { UploadCloud, FileAudio } from 'lucide-react';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelect }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="relative w-full">
        <input
          type="file"
          accept="audio/*,.aac"
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-indigo-200 rounded-xl bg-indigo-50 hover:bg-indigo-100 transition-colors text-center">
            <div className="p-4 bg-white rounded-full shadow-sm mb-4">
                <UploadCloud className="w-8 h-8 text-indigo-600" />
            </div>
            <h3 className="text-lg font-semibold text-indigo-900 mb-1">Click to upload audio</h3>
            <p className="text-sm text-indigo-600/80 mb-4">MP3, WAV, AAC, M4A supported</p>
            <div className="flex items-center gap-2 text-xs text-indigo-400 font-medium bg-white/50 px-3 py-1 rounded-full">
                <FileAudio size={12} />
                <span>Max size recommended: 20MB</span>
            </div>
        </div>
    </div>
  );
};

export default FileUploader;