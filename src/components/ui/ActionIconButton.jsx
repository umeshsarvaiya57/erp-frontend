import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ViewIcon,
  EditIcon,
  DeleteIcon,
  WhatsAppIcon,
  RemindIcon,
  AnnounceIcon,
  ConvertIcon,
  UserConvertIcon,
  LedgerIcon,
  AdjustStockIcon,
  FollowUpIcon,
  PurchaseIcon,
  ReturnIcon,
  CancelIcon,
  PrintIcon,
  PowerIcon,
} from '../svg';

export { WhatsAppIcon };

const VARIANT_MAP = {
  view: {
    icon: ViewIcon,
    classes: 'bg-sky-50 border-sky-200/80 text-sky-600 hover:bg-sky-600 hover:border-sky-600 hover:text-white',
  },
  edit: {
    icon: EditIcon,
    classes: 'bg-blue-50 border-blue-200/80 text-blue-600 hover:bg-blue-600 hover:border-blue-600 hover:text-white',
  },
  delete: {
    icon: DeleteIcon,
    classes: 'bg-red-50 border-red-200/80 text-red-600 hover:bg-red-600 hover:border-red-600 hover:text-white',
  },
  whatsapp: {
    icon: WhatsAppIcon,
    classes: 'bg-emerald-50 border-emerald-200/80 text-emerald-600 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white',
  },
  remind: {
    icon: RemindIcon,
    classes: 'bg-emerald-50 border-emerald-200/80 text-emerald-600 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white',
  },
  announce: {
    icon: AnnounceIcon,
    classes: 'bg-emerald-50 border-emerald-200/80 text-emerald-600 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white',
  },
  convert: {
    icon: ConvertIcon,
    classes: 'bg-emerald-50 border-emerald-200/80 text-emerald-600 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white',
  },
  convertUser: {
    icon: UserConvertIcon,
    classes: 'bg-emerald-50 border-emerald-200/80 text-emerald-600 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white',
  },
  ledger: {
    icon: LedgerIcon,
    classes: 'bg-violet-50 border-violet-200/80 text-violet-600 hover:bg-violet-600 hover:border-violet-600 hover:text-white',
  },
  adjust: {
    icon: AdjustStockIcon,
    classes: 'bg-indigo-50 border-indigo-200/80 text-indigo-600 hover:bg-indigo-600 hover:border-indigo-600 hover:text-white',
  },
  followup: {
    icon: FollowUpIcon,
    classes: 'bg-indigo-50 border-indigo-200/80 text-indigo-600 hover:bg-indigo-600 hover:border-indigo-600 hover:text-white',
  },
  purchase: {
    icon: PurchaseIcon,
    classes: 'bg-indigo-50 border-indigo-200/80 text-indigo-600 hover:bg-indigo-600 hover:border-indigo-600 hover:text-white',
  },
  creditNote: {
    icon: ReturnIcon,
    classes: 'bg-amber-50 border-amber-200/80 text-amber-600 hover:bg-amber-500 hover:border-amber-500 hover:text-white',
  },
  cancel: {
    icon: CancelIcon,
    classes: 'bg-rose-50 border-rose-200/80 text-rose-600 hover:bg-rose-600 hover:border-rose-600 hover:text-white',
  },
  print: {
    icon: PrintIcon,
    classes: 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-800 hover:border-slate-800 hover:text-white',
  },
  powerOff: {
    icon: PowerIcon,
    classes: 'bg-red-50 border-red-200/80 text-red-600 hover:bg-red-600 hover:border-red-600 hover:text-white',
  },
  powerOn: {
    icon: PowerIcon,
    classes: 'bg-emerald-50 border-emerald-200/80 text-emerald-600 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white',
  },
};

export const ActionIconButton = ({
  variant = 'view',
  label,
  onClick,
  disabled = false,
  loading = false,
  className = '',
  type = 'button',
}) => {
  const config = VARIANT_MAP[variant] || VARIANT_MAP.view;
  const Icon = config.icon;
  const btnRef = useRef(null);
  const [tooltipPos, setTooltipPos] = useState(null);

  const showTooltip = () => {
    if (!label || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setTooltipPos({
      top: rect.top - 8,
      left: rect.left + rect.width / 2,
    });
  };

  const hideTooltip = () => setTooltipPos(null);

  useEffect(() => {
    if (!tooltipPos) return;
    const clear = () => setTooltipPos(null);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [tooltipPos]);

  return (
    <>
      <button
        ref={btnRef}
        type={type}
        onClick={(e) => {
          hideTooltip();
          onClick?.(e);
        }}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        onFocus={showTooltip}
        onBlur={hideTooltip}
        disabled={disabled || loading}
        aria-label={label}
        className={`h-7 w-7 inline-flex items-center justify-center rounded-lg border transition-all duration-150 shadow-sm hover:shadow active:scale-95 disabled:opacity-45 disabled:pointer-events-none shrink-0 ${config.classes} ${className}`}
      >
        <Icon className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
      </button>

      {tooltipPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: `${tooltipPos.top}px`,
              left: `${tooltipPos.left}px`,
              transform: 'translate(-50%, -100%)',
            }}
            className="z-[9999] pointer-events-none whitespace-nowrap px-2 py-1 rounded-md bg-slate-900 text-white text-[11px] leading-none shadow-lg"
          >
            {label}
          </div>,
          document.body
        )}
    </>
  );
};

export default ActionIconButton;
