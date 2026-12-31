import React from 'react';
import { formatCurrency } from '../../utils/formatters';

/**
 * Thermal POS Receipt (80mm) Component
 */
export const ThermalReceipt = ({
  sale,
  business = null,
  cashierName = '',
  terms = [
    'Goods once sold will not be taken back.',
    'No Exchange without Original Invoice & Barcode.',
    'Exchange only within 7 Days.',
    'Subject To Jurisdiction.'
  ],
  showQR = true,
  printableId = 'thermal-printable-area'
}) => {
  if (!sale) return null;

  const biz = sale?.businessId || business || {};
  const bName = biz?.name || 'Business Store';
  const bAddress = biz?.address || '';
  const bMobile = biz?.mobile || '';
  const bGst = biz?.gstNumber || '';

  const invoiceNo = sale?.invoiceNumber || 'N/A';
  const dateStr = sale?.createdAt
    ? new Date(sale.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-')
    : new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
  const timeStr = sale?.createdAt
    ? new Date(sale.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
    : '';

  const custName = sale?.customerId?.name || 'Walk-in Customer';
  const custMobile = sale?.customerId?.mobile || '';
  const paymentMethod = sale?.paymentMethod || 'CASH';

  const items = sale?.items || [];
  const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const grossAmount = Number(
    sale?.subtotal ?? items.reduce((sum, i) => sum + (Number(i.rate) || 0) * (Number(i.quantity) || 0), 0)
  );
  const totalDiscount = Number(
    sale?.discountTotal ?? items.reduce((sum, i) => sum + (Number(i.discount) || 0) * (Number(i.quantity) || 0), 0)
  );
  const gstTotal = Number(sale?.gstTotal ?? ((Number(sale?.cgst) || 0) + (Number(sale?.sgst) || 0) + (Number(sale?.igst) || 0)));
  const netAmount = Number(sale?.grandTotal ?? (grossAmount - totalDiscount + gstTotal));
  const paidAmount = Number(sale?.paidAmount ?? 0);
  const dueAmount = Number(sale?.dueAmount ?? Math.max(0, netAmount - paidAmount));
  const qrSrc = sale?.qrDataUrl || '';

  return (
    <div
      id={printableId}
      className="thermal-receipt-container bg-white text-black font-mono p-3 select-none mx-auto border border-slate-300 shadow-sm print:shadow-none print:border-none print:p-0"
      style={{
        width: '300px',
        fontSize: '11px',
        lineHeight: '1.25'
      }}
    >
      {/* Store Header */}
      <div className="text-center mb-1">
        <div className="text-xs font-bold tracking-widest uppercase">TAX INVOICE</div>
        <h2 className="text-lg font-black uppercase tracking-tight leading-tight mt-0.5">{bName}</h2>
        {bAddress && <div className="text-[10px] leading-tight px-1 mt-0.5">{bAddress}</div>}
        {bMobile && <div className="text-[11px] font-bold mt-0.5">Ph No : {bMobile}</div>}
        {bGst && <div className="text-[10px] font-bold mt-0.5">GSTIN : {bGst}</div>}
      </div>

      {/* Double Dashed Divider */}
      <div className="border-t border-b border-dashed border-black my-1 py-0.5 flex justify-between text-[11px]">
        <span>Bill No : <b className="font-bold">{invoiceNo}</b></span>
        <span>Date : {dateStr}</span>
      </div>

      {cashierName || timeStr ? (
        <div className="flex justify-between text-[10px] mb-1">
          <span>{cashierName ? <>User : <b>{cashierName}</b></> : ''}</span>
          <span>{timeStr ? `Time : ${timeStr}` : ''}</span>
        </div>
      ) : null}

      {/* Customer Info */}
      <div className="border-t border-dashed border-black pt-1 mb-1">
        <div className="font-bold text-[11px] truncate">
          M/S. : {custName}
        </div>
        {custMobile && (
          <div className="text-[10px]">
            Mob : {custMobile}
          </div>
        )}
      </div>

      {/* Items Table Header */}
      <div className="border-t border-b border-dashed border-black py-1 text-[10px] font-bold grid grid-cols-12 gap-1 uppercase">
        <div className="col-span-5">Particulars</div>
        <div className="col-span-1 text-center">Qty</div>
        <div className="col-span-2 text-right">Rate</div>
        <div className="col-span-2 text-right">Disc</div>
        <div className="col-span-2 text-right">Amt</div>
      </div>

      {/* Items List */}
      <div className="divide-y divide-dotted divide-black/30 my-1">
        {items.map((item, idx) => {
          const name = item.productName || item.productId?.name || `Item ${idx + 1}`;
          const qty = Number(item.quantity) || 1;
          const rate = Number(item.rate || 0);
          const disc = Number(item.discount || 0) * qty;
          const amt = Number(item.total ?? (rate * qty - disc + (Number(item.gstAmount) || 0)));

          return (
            <div key={item._id || idx} className="py-1 text-[10px] grid grid-cols-12 gap-1 items-start">
              <div className="col-span-5 font-bold uppercase leading-tight pr-0.5 break-words">{name}</div>
              <div className="col-span-1 text-center">{qty}</div>
              <div className="col-span-2 text-right">{rate.toFixed(0)}</div>
              <div className="col-span-2 text-right">{disc > 0 ? disc.toFixed(0) : '0'}</div>
              <div className="col-span-2 text-right font-bold">{amt.toFixed(0)}</div>
            </div>
          );
        })}
      </div>

      {/* Summary Divider */}
      <div className="border-t border-b border-dashed border-black py-1 my-1 flex justify-between text-[11px] font-bold">
        <span>Total Qty : {totalQty}</span>
        <span>Gross Amt : {formatCurrency(grossAmount)}</span>
      </div>

      {/* Totals Breakdown */}
      <div className="space-y-0.5 text-[11px] my-1.5">
        {totalDiscount > 0 && (
          <div className="flex justify-between">
            <span>Discount :</span>
            <span>- {formatCurrency(totalDiscount)}</span>
          </div>
        )}
        {Number(sale?.cgst || 0) > 0 && (
          <div className="flex justify-between text-[10px]">
            <span>CGST :</span>
            <span>{formatCurrency(sale.cgst)}</span>
          </div>
        )}
        {Number(sale?.sgst || 0) > 0 && (
          <div className="flex justify-between text-[10px]">
            <span>SGST :</span>
            <span>{formatCurrency(sale.sgst)}</span>
          </div>
        )}
        {Number(sale?.igst || 0) > 0 && (
          <div className="flex justify-between text-[10px]">
            <span>IGST :</span>
            <span>{formatCurrency(sale.igst)}</span>
          </div>
        )}
      </div>

      {/* Net Payable Box */}
      <div className="border-t-2 border-b-2 border-double border-black py-1.5 my-1.5 flex justify-between text-base font-black">
        <span>NET AMOUNT :</span>
        <span>{formatCurrency(netAmount)}</span>
      </div>

      {/* Payment Received Details */}
      <div className="space-y-0.5 text-[11px] my-1.5">
        <div className="flex justify-between font-bold">
          <span>{paymentMethod.replace(/_/g, ' ')} Received :</span>
          <span>{formatCurrency(paidAmount)}</span>
        </div>
        {dueAmount > 0 && (
          <div className="flex justify-between font-black">
            <span>Balance Due :</span>
            <span>{formatCurrency(dueAmount)}</span>
          </div>
        )}
        {totalDiscount > 0 && (
          <div className="text-center font-bold border-t border-b border-dashed border-black py-1 my-1 text-xs">
            Your Total Saving: Rs. {formatCurrency(totalDiscount)}
          </div>
        )}
      </div>

      {/* Terms & Conditions */}
      {Array.isArray(terms) && terms.length > 0 && (
        <div className="text-[9px] leading-tight mt-2 space-y-0.5">
          <div className="font-bold underline mb-0.5">Terms &amp; Conditions:</div>
          {terms.map((t, i) => (
            <div key={i}>* {t}</div>
          ))}
        </div>
      )}

      {/* Footer Message & QR Code */}
      <div className="text-center mt-3 pt-1 border-t border-dashed border-black">
        <div className="font-bold text-[11px] tracking-wide mb-2">THANK YOU! VISIT AGAIN</div>

        {showQR && qrSrc && (
          <div className="flex flex-col items-center justify-center my-2">
            <img
              src={qrSrc}
              alt="Invoice QR Code"
              className="w-24 h-24 border border-black/10 p-0.5 bg-white"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ThermalReceipt;
