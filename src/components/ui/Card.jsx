import React from 'react';

export const Card = ({
  title,
  subtitle,
  extra,
  headerAction,
  className = '',
  bodyClassName = '',
  children,
  ...props
}) => {
  const rightSlot = extra ?? headerAction;
  const TitleTag = typeof title === 'string' ? 'h3' : 'div';
  const hasCustomPadding = /(?:^|\s)(?:p|px|py|pt|pr|pb|pl)-/.test(bodyClassName);
  return (
    <div
      className={`bg-white rounded-xl sm:rounded-2xl border border-slate-200 shadow-sm overflow-hidden ${className}`}
      {...props}
    >
      {(title || subtitle || rightSlot) && (
        <div className="px-3 py-2.5 sm:px-6 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-2 sm:gap-3 flex-wrap">
          <div>
            {title && <TitleTag className="text-sm sm:text-base font-semibold text-slate-900">{title}</TitleTag>}
            {subtitle && <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">{subtitle}</p>}
          </div>
          {rightSlot && <div className="flex items-center gap-1.5 sm:gap-2">{rightSlot}</div>}
        </div>
      )}
      <div className={`${hasCustomPadding ? '' : 'p-3 sm:p-6'} ${bodyClassName}`}>
        {children}
      </div>
    </div>
  );
};

export default Card;
