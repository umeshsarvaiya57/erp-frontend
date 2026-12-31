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
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden ${className}`}
      {...props}
    >
      {(title || subtitle || rightSlot) && (
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
          <div>
            {title && <TitleTag className="text-base font-semibold text-slate-900">{title}</TitleTag>}
            {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
          </div>
          {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
        </div>
      )}
      <div className={`p-6 ${bodyClassName}`}>
        {children}
      </div>
    </div>
  );
};

export default Card;
