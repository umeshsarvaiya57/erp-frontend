import React from 'react';
import { Inbox } from 'lucide-react';
import { Loader } from './Loader';

export const TableEmptyRow = ({
  colSpan,
  title = 'No records found',
  description = '',
  icon: Icon = Inbox,
  compact = false,
}) => (
  <tr className="bg-white hover:bg-white">
    <td colSpan={colSpan} className="table-empty-cell text-center">
      <div
        className={`flex flex-col items-center justify-center w-full max-w-sm sm:max-w-md mx-auto px-4 ${
          compact ? 'min-h-[120px] sm:min-h-[140px] py-2' : 'min-h-[155px] sm:min-h-[195px] py-3'
        }`}
      >
        <div className="flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-slate-100 text-slate-400 mb-2.5 sm:mb-3 border border-slate-200/70">
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
        <p className="empty-state-title text-[13px] sm:text-sm text-slate-800 leading-snug">
          {title}
        </p>
        {description && (
          <p className="text-[11.5px] sm:text-xs text-slate-400 mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </td>
  </tr>
);

export const Table = ({
  headers = [],
  loading = false,
  className = '',
  children
}) => {
  return (
    <div className="w-full border border-slate-200 rounded-xl sm:rounded-2xl bg-white shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className={`min-w-full divide-y divide-slate-200 text-left text-[11.5px] sm:text-[13px] ${className}`}>
          <thead className="bg-slate-900 text-white font-semibold text-[11.5px] sm:text-[13px] uppercase tracking-wider">
            <tr>
              {headers.map((header, idx) => (
                <th key={idx} scope="col" className="px-2 py-2 sm:px-3 sm:py-2.5 select-none font-semibold text-white whitespace-nowrap">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white text-slate-600 font-normal">
            {loading ? (
              <tr>
                <td colSpan={headers.length} className="text-center">
                  <div className="flex flex-col items-center justify-center min-h-[155px] sm:min-h-[195px]">
                    <Loader size="md" />
                    <span className="text-xs text-slate-400 mt-2 block font-medium">Loading data...</span>
                  </div>
                </td>
              </tr>
            ) : (
              children
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Table;
