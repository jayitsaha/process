import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { HiCloudUpload, HiX, HiDocument } from 'react-icons/hi';
import { cn } from '../../lib/utils';

export default function FileUpload({ files = [], onFilesChange, accept, maxFiles = 10, maxSize = 50 * 1024 * 1024, className }) {
  const onDrop = useCallback((acceptedFiles) => {
    onFilesChange([...files, ...acceptedFiles]);
  }, [files, onFilesChange]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxFiles: maxFiles - files.length,
    maxSize,
  });

  const removeFile = (index) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className={cn('space-y-3', className)}>
      <div
        {...getRootProps()}
        className={cn(
          'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200',
          isDragActive
            ? 'border-accent-teal bg-accent-teal/5'
            : 'border-dark-600 hover:border-dark-500 hover:bg-dark-800/50'
        )}
      >
        <input {...getInputProps()} />
        <HiCloudUpload className="w-10 h-10 mx-auto text-dark-500 mb-2" />
        <p className="text-sm text-dark-300">
          {isDragActive ? 'Drop files here...' : 'Drag & drop files or click to browse'}
        </p>
        <p className="text-xs text-dark-500 mt-1">PDF, JPG, PNG up to 50MB</p>
      </div>
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, i) => (
            <div key={i} className="flex items-center gap-3 p-2 bg-dark-800 rounded-lg">
              <HiDocument className="w-5 h-5 text-accent-teal flex-shrink-0" />
              <span className="text-sm text-dark-200 truncate flex-1">{file.name}</span>
              <span className="text-xs text-dark-500">{(file.size / 1024).toFixed(0)}KB</span>
              <button onClick={() => removeFile(i)} className="p-1 hover:bg-dark-700 rounded">
                <HiX className="w-4 h-4 text-dark-400" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
