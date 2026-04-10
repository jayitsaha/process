import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { HiCloudUpload, HiX, HiDocument, HiPhotograph, HiDocumentText, HiCheckCircle, HiExclamation } from 'react-icons/hi';
import { cn } from '../../lib/utils';

const FILE_ICONS = {
  'application/pdf': HiDocumentText,
  'image/jpeg': HiPhotograph,
  'image/jpg': HiPhotograph,
  'image/png': HiPhotograph,
};

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentUploadZone({
  files = [],
  onFilesChange,
  suggestedDocuments = [],
  maxFiles = 20,
  maxSize = 50 * 1024 * 1024,
  className,
}) {
  const [dragCounter, setDragCounter] = useState(0);

  const onDrop = useCallback(
    (acceptedFiles, rejectedFiles) => {
      if (rejectedFiles.length > 0) {
        // Could show toasts for rejected files
      }
      const newFiles = [...files, ...acceptedFiles].slice(0, maxFiles);
      onFilesChange(newFiles);
    },
    [files, onFilesChange, maxFiles]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
    maxFiles: maxFiles - files.length,
    maxSize,
    noClick: false,
  });

  const removeFile = (index) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Suggested documents checklist */}
      {suggestedDocuments.length > 0 && (
        <div className="p-4 bg-dark-800/60 border border-dark-600 rounded-xl">
          <h4 className="text-sm font-medium text-dark-200 mb-3 flex items-center gap-2">
            <HiDocumentText className="w-4 h-4 text-accent-teal" />
            Recommended Documents
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {suggestedDocuments.map((doc, i) => {
              const isUploaded = files.some(
                (f) => f.name.toLowerCase().includes(doc.toLowerCase().split(' ')[0].toLowerCase())
              );
              return (
                <div
                  key={i}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-xs',
                    isUploaded
                      ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                      : 'bg-dark-700/50 border border-dark-600 text-dark-400'
                  )}
                >
                  {isUploaded ? (
                    <HiCheckCircle className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                  ) : (
                    <HiExclamation className="w-4 h-4 flex-shrink-0 text-amber-400" />
                  )}
                  {doc}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={cn(
          'relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-300',
          isDragActive
            ? 'border-accent-teal bg-accent-teal/5 shadow-[0_0_30px_rgba(20,184,166,0.15)]'
            : 'border-dark-600 hover:border-dark-500 hover:bg-dark-800/30'
        )}
      >
        <input {...getInputProps()} />

        <div className={cn(
          'w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4 transition-all duration-300',
          isDragActive
            ? 'bg-accent-teal/20 scale-110'
            : 'bg-dark-700'
        )}>
          <HiCloudUpload className={cn(
            'w-8 h-8 transition-colors duration-300',
            isDragActive ? 'text-accent-teal' : 'text-dark-500'
          )} />
        </div>

        <p className="text-sm font-medium text-dark-200">
          {isDragActive ? 'Drop files here to upload' : 'Drag and drop claim documents'}
        </p>
        <p className="text-xs text-dark-500 mt-1.5">
          PDF, JPG, PNG -- up to {formatFileSize(maxSize)} per file, max {maxFiles} files
        </p>

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); open(); }}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 border border-dark-600 rounded-lg text-sm text-dark-200 transition-colors"
        >
          <HiDocument className="w-4 h-4" />
          Browse Files
        </button>
      </div>

      {/* Uploaded files list */}
      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-dark-300">
              {files.length} file{files.length !== 1 ? 's' : ''} selected
            </h4>
            <button
              onClick={() => onFilesChange([])}
              className="text-xs text-dark-500 hover:text-rose-400 transition-colors"
            >
              Clear all
            </button>
          </div>
          <div className="space-y-1.5">
            {files.map((file, i) => {
              const FileIcon = FILE_ICONS[file.type] || HiDocument;
              return (
                <div
                  key={i}
                  className="flex items-center gap-3 px-3 py-2.5 bg-dark-800/60 border border-dark-700 rounded-lg group hover:border-dark-600 transition-colors"
                >
                  <div className="p-1.5 rounded-lg bg-dark-700">
                    <FileIcon className="w-4 h-4 text-accent-teal" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-dark-200 truncate">{file.name}</p>
                    <p className="text-xs text-dark-500">{formatFileSize(file.size)}</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                    className="p-1 rounded hover:bg-dark-600 text-dark-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <HiX className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
