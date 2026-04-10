import Button from './Button';
import { HiChevronLeft, HiChevronRight } from 'react-icons/hi';

export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2">
      <Button variant="ghost" size="icon" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
        <HiChevronLeft className="w-4 h-4" />
      </Button>
      <span className="text-sm text-dark-400">
        Page {page} of {totalPages}
      </span>
      <Button variant="ghost" size="icon" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>
        <HiChevronRight className="w-4 h-4" />
      </Button>
    </div>
  );
}
