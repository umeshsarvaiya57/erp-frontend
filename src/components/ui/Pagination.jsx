import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const getPageNumbers = (current, totalPages) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) pages.push('ellipsis-start');
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < totalPages - 1) pages.push('ellipsis-end');

  pages.push(totalPages);
  return pages;
};

export const Pagination = ({
  page = 1,
  totalPages = 1,
  onPageChange,
  limit = 10,
  total = 0,
  className = '',
}) => {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safeLimit = Math.max(1, Number(limit) || 10);
  const safeTotalPages = Math.max(1, Number(totalPages) || Math.ceil(safeTotal / safeLimit) || 1);
  const safePage = Math.min(Math.max(1, Number(page) || 1), safeTotalPages);

  const startEntry = safeTotal === 0 ? 0 : (safePage - 1) * safeLimit + 1;
  const endEntry = safeTotal === 0 ? 0 : Math.min(safePage * safeLimit, safeTotal);
  const pageNumbers = getPageNumbers(safePage, safeTotalPages);

  const handlePage = (nextPage) => {
    if (!onPageChange) return;
    if (nextPage < 1 || nextPage > safeTotalPages || nextPage === safePage) return;
    onPageChange(nextPage);
  };

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4 border border-slate-200 bg-white px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl shadow-sm select-none shrink-0 ${className}`}
    >
      <div className="text-[11px] sm:text-xs text-slate-500 font-medium text-center sm:text-left">
        {safeTotal === 0 ? (
          <span>Showing 0 entries</span>
        ) : (
          <>
            Showing <span className="font-semibold text-slate-900">{startEntry}</span>–
            <span className="font-semibold text-slate-900">{endEntry}</span> of{' '}
            <span className="font-semibold text-slate-900">{safeTotal}</span> entries
          </>
        )}
      </div>

      <div className="flex items-center justify-center sm:justify-end gap-1 flex-wrap">
        <button
          type="button"
          disabled={safePage <= 1 || safeTotal === 0}
          onClick={() => handlePage(safePage - 1)}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] sm:text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 transition-colors disabled:opacity-45 disabled:pointer-events-none"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Prev</span>
        </button>

        {pageNumbers.map((item) =>
          typeof item === 'string' ? (
            <span
              key={item}
              className="inline-flex items-center justify-center h-7 sm:h-8 px-1 text-xs text-slate-400"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => handlePage(item)}
              disabled={safeTotal === 0}
              aria-current={item === safePage ? 'page' : undefined}
              className={`inline-flex items-center justify-center min-w-[28px] sm:min-w-[32px] h-7 sm:h-8 px-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors border ${
                item === safePage
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300'
              } disabled:opacity-45 disabled:pointer-events-none`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          disabled={safePage >= safeTotalPages || safeTotal === 0}
          onClick={() => handlePage(safePage + 1)}
          aria-label="Next page"
          className="inline-flex items-center gap-1 h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] sm:text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 transition-colors disabled:opacity-45 disabled:pointer-events-none"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
