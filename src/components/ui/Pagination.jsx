import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export const Pagination = ({
  page = 1,
  totalPages = 1,
  onPageChange,
  limit = 20,
  total = 0
}) => {
  if (totalPages <= 1) return null;

  const startEntry = (page - 1) * limit + 1;
  const endEntry = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between border-t border-slate-100 bg-white px-3 py-2.5 sm:px-6 sm:py-4 flex-wrap gap-2 sm:gap-4 select-none shrink-0 rounded-b-xl sm:rounded-b-2xl">
      <div className="text-[11px] sm:text-xs text-slate-500 font-medium">
        Showing <span className="font-semibold text-slate-900">{startEntry}</span> to{' '}
        <span className="font-semibold text-slate-900">{endEntry}</span> of{' '}
        <span className="font-semibold text-slate-900">{total}</span> entries
      </div>
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          startIcon={<ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
        >
          Prev
        </Button>
        <div className="text-[11px] sm:text-xs font-bold text-slate-600 px-1.5 sm:px-3 uppercase tracking-wider whitespace-nowrap">
          {page} / {totalPages}
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          endIcon={<ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
