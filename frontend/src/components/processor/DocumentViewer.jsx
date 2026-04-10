import { HiX, HiDownload, HiZoomIn, HiZoomOut, HiDocument } from 'react-icons/hi';
import Button from '../ui/Button';

export default function DocumentViewer({ document, onClose }) {
  if (!document) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        <div className="p-4 rounded-full bg-dark-800 mb-4">
          <HiDocument className="w-10 h-10 text-dark-600" />
        </div>
        <p className="text-sm text-dark-500">Select a document to preview</p>
        <p className="text-xs text-dark-600 mt-1">Click on any document from the panel</p>
      </div>
    );
  }

  const fileUrl = document.url || document.filePath || '';
  const isPdf = fileUrl.toLowerCase().endsWith('.pdf') || document.mimeType?.includes('pdf');
  const isImage = document.mimeType?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(fileUrl);

  return (
    <div className="flex flex-col h-full">
      {/* Viewer header */}
      <div className="flex items-center justify-between px-4 py-2 bg-dark-800/80 border-b border-dark-700 rounded-t-xl">
        <div className="min-w-0">
          <p className="text-sm font-medium text-dark-200 truncate">
            {document.originalName || document.fileName || document.name || 'Document'}
          </p>
          <p className="text-[10px] text-dark-500 uppercase">
            {document.type || document.classification || 'Document'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {fileUrl && (
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
            >
              <HiDownload className="w-4 h-4" />
            </a>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
            >
              <HiX className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Viewer body */}
      <div className="flex-1 overflow-auto bg-dark-900/50 rounded-b-xl">
        {isPdf && fileUrl ? (
          <iframe
            src={`${fileUrl}#toolbar=0`}
            className="w-full h-full min-h-[500px]"
            title={document.originalName || 'Document preview'}
          />
        ) : isImage && fileUrl ? (
          <div className="flex items-center justify-center p-4 h-full">
            <img
              src={fileUrl}
              alt={document.originalName || 'Document'}
              className="max-w-full max-h-full object-contain rounded-lg"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center">
            <div className="p-4 rounded-full bg-dark-800 mb-4">
              <HiDocument className="w-10 h-10 text-dark-600" />
            </div>
            <p className="text-sm text-dark-400">Preview not available</p>
            <p className="text-xs text-dark-500 mt-1">
              {document.mimeType || 'Unknown format'}
            </p>
            {fileUrl && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3"
              >
                <Button variant="secondary" size="sm">
                  <HiDownload className="w-4 h-4" />
                  Download File
                </Button>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
