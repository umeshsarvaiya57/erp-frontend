import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const NON_ROUTABLE_SEGMENTS = new Set(['invoices', 'settings', 'public']);

export const Breadcrumb = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter(Boolean);

  if (pathnames.length === 0 || pathnames[0] === 'dashboard') return null;

  return (
    <nav className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs text-slate-500 font-semibold select-none pb-2 sm:pb-3.5 overflow-x-auto print:hidden">
      <Link to="/dashboard" className="hover:text-slate-700 transition-colors flex items-center gap-1">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {pathnames.map((name, index) => {
        const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
        const isLast = index === pathnames.length - 1;
        const displayName = name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, ' ');
        const isLinkable = !isLast && !NON_ROUTABLE_SEGMENTS.has(name);

        return (
          <React.Fragment key={routeTo}>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            {isLinkable ? (
              <Link to={routeTo} className="hover:text-slate-700 transition-colors shrink-0">
                {displayName}
              </Link>
            ) : (
              <span className={`${isLast ? 'text-slate-800 font-bold' : 'text-slate-500'} shrink-0 truncate max-w-[150px]`}>
                {displayName}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export default Breadcrumb;
