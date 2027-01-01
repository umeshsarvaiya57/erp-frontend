import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { TextField } from '../ui/TextField';
import { salesApi } from '../../api/salesApi';
import { formatCurrency } from '../../utils/formatters';
import { toast } from '../ui/toast/toastService';

export const PartialReturnModal = ({ sale, onClose }) => {
  const queryClient = useQueryClient();
  const [returnQtys, setReturnQtys] = useState({});
  const [refundMethod, setRefundMethod] = useState('ADJUST_BALANCE');
  const [reason, setReason] = useState('');

  const { data: priorReturnsRes } = useQuery({
    queryKey: ['sale-returns', sale?._id],
    queryFn: () => salesApi.getSaleReturns(sale._id),
    enabled: Boolean(sale?._id),
  });

  useEffect(() => {
    setReturnQtys({});
    setRefundMethod('ADJUST_BALANCE');
    setReason('');
  }, [sale?._id]);

  const returnedByProduct = {};
  for (const r of priorReturnsRes?.data || []) {
    for (const ri of r.items || []) {
      const pid = typeof ri.productId === 'object' ? ri.productId._id : ri.productId;
      returnedByProduct[pid] = (returnedByProduct[pid] || 0) + Number(ri.quantity || 0);
    }
  }

  const mutation = useMutation({
    mutationFn: (payload) => salesApi.partialReturnSale(sale._id, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Credit note created.');
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['sale-returns', sale._id] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      onClose();
    },
    onError: (err) => toast.error(err.message || 'Failed to process partial return.'),
  });

  if (!sale) return null;

  // Deduplicate sold lines by productId for clean display
  const groupedItems = Object.values(
    (sale.items || []).reduce((acc, item) => {
      const pid = typeof item.productId === 'object' ? item.productId._id : item.productId;
      if (!acc[pid]) {
        acc[pid] = {
          productId: pid,
          productName: item.productName,
          soldQty: Number(item.quantity || 0),
          rate: Number(item.rate || 0),
          discount: Number(item.discount || 0),
          gstRate: Number(item.gstRate || 0),
        };
      } else {
        acc[pid].soldQty += Number(item.quantity || 0);
      }
      return acc;
    }, {})
  );

  const estimatedRefund = groupedItems.reduce((sum, item) => {
    const qty = Number(returnQtys[item.productId] || 0);
    if (qty <= 0) return sum;
    const taxable = Math.max(0, (item.rate - item.discount) * qty);
    const gst = taxable * (item.gstRate / 100);
    return sum + taxable + gst;
  }, 0);

  const handleSubmit = () => {
    const items = groupedItems
      .map((item) => ({ productId: item.productId, quantity: Number(returnQtys[item.productId] || 0) }))
      .filter((i) => i.quantity > 0);
    if (items.length === 0) return toast.error('Enter return quantity for at least one item.');
    mutation.mutate({ items, refundMethod, reason: reason.trim() || undefined });
  };

  return (
    <Modal
      isOpen={Boolean(sale)}
      onClose={onClose}
      title={`Partial Return / Credit Note — #${sale.invoiceNumber}`}
      size="lg"
      footer={
        <>
          <span className="mr-auto text-sm font-bold text-slate-900">
            Credit Total: ₹ {formatCurrency(estimatedRefund)}
          </span>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={mutation.isPending} onClick={handleSubmit}>
            Create Credit Note
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
          {groupedItems.map((item) => {
            const already = returnedByProduct[item.productId] || 0;
            const maxRet = Math.max(0, item.soldQty - already);
            return (
              <div key={item.productId} className="p-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{item.productName}</p>
                  <p className="text-slate-500">
                    Sold: {item.soldQty} • Returned: {already} • Returnable: <b>{maxRet}</b> (₹{formatCurrency(item.rate)} + {item.gstRate}% GST)
                  </p>
                </div>
                <input
                  type="number"
                  min="0"
                  max={maxRet}
                  disabled={maxRet === 0}
                  value={returnQtys[item.productId] ?? ''}
                  onChange={(e) => {
                    const val = Math.min(maxRet, Math.max(0, Number(e.target.value || 0)));
                    setReturnQtys((prev) => ({ ...prev, [item.productId]: val }));
                  }}
                  placeholder="0"
                  className="w-20 h-9 px-2.5 text-center font-bold border border-slate-300 rounded-lg disabled:bg-slate-100"
                />
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Refund Mode</label>
            <Select
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value)}
              options={[
                { value: 'ADJUST_BALANCE', label: 'Adjust Customer Due Balance' },
                { value: 'CASH', label: 'Cash Refund' },
                { value: 'UPI', label: 'UPI Refund' },
                { value: 'BANK_TRANSFER', label: 'Bank Transfer Refund' },
              ]}
            />
          </div>
          <TextField
            label="Reason (Optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Damaged item, size exchange..."
          />
        </div>
      </div>
    </Modal>
  );
};

export default PartialReturnModal;
