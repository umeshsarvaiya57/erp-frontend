import React from 'react';
import { Loader } from './Loader';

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
                <td colSpan={headers.length} className="px-3 py-8 sm:px-6 sm:py-12 text-center">
                  <Loader size="md" />
                  <span className="text-xs text-slate-400 mt-2 block font-medium">Loading data...</span>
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
