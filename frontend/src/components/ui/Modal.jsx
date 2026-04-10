import { Fragment } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { HiX } from 'react-icons/hi';
import { cn } from '../../lib/utils';

export default function Modal({ open, onClose, title, description, children, className, size = 'md' }) {
  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-6xl',
  };

  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 animate-fade-in" />
        <Dialog.Content
          className={cn(
            'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50',
            'bg-dark-800 border border-dark-600 rounded-xl shadow-2xl p-6',
            'w-[95vw] animate-slide-up',
            sizes[size],
            className
          )}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              {title && <Dialog.Title className="text-lg font-semibold text-dark-100">{title}</Dialog.Title>}
              {description && <Dialog.Description className="text-sm text-dark-400 mt-1">{description}</Dialog.Description>}
            </div>
            <Dialog.Close asChild>
              <button className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors">
                <HiX className="w-5 h-5" />
              </button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
