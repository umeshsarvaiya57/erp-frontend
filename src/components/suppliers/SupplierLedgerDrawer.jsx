import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Drawer } from '../ui/Drawer';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { TextField } from '../ui/TextField';
import { Select } from '../ui/Select';
import { supplierApi } from '../../api/supplierApi';
import { formatCurrency } from '../../utils/formatters';
import { toast } from '../ui/toast/toastService';

const PAYMENT_METHODS = [
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
];

export const SupplierLedgerDrawer = ({ supplierId, onClose }) => {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');

  const { data: res, isLoading } = useQuery({
    queryKey: ['supplier-ledger', supplierId],
    queryFn: () => supplierApi.getSupplierLedger(supplierId),
    enabled: Boolean(supplierId),
  });

  const ledger = res?.data;
  const supplier = ledger?.supplier;
  const summary = ledger?.summary || { totalPurchased: 0, totalPaid: 0, payableBalance: 0 };

  const payMutation = useMutation({
    mutationFn: (payload) => supplierApi.recordSupplierPayment(supplierId, payload),
    onSuccess: (r) => {
      toast.success(r.message || 'Supplier payment recorded.');
      setAmount('');
      setReferenceNumber('');
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['supplier-ledger', supplierId] });
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      queryClient.invalidateQueries({ queryKey: ['daybook'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to record supplier payment.'),
  });

  const handleRecordPayment = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return toast.error('Enter a valid amount > 0.');
    payMutation.mutate({
      amount: num,
      paymentMethod,
      referenceNumber: referenceNumber.trim() || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Drawer
      isOpen={Boolean(supplierId)}
      onClose={onClose}
      placement="right"
      title={supplier ? `${supplier.name} — Supplier Ledger` : 'Supplier Ledger'}
    >
      {isLoading || !ledger ? (
        <p className="py-8 text-center text-xs text-slate-400">Loading supplier ledger...</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Purchased</span>
              <span className="text-sm font-bold text-slate-900">₹ {formatCurrency(summary.totalPurchased)}</span>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-[10px] font-bold uppercase text-emerald-600 block">Paid</span>
              <span className="text-sm font-bold text-emerald-700">₹ {formatCurrency(summary.totalPaid)}</span>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
              <span className="text-[10px] font-bold uppercase text-amber-600 block">Payable</span>
              <span className="text-sm font-bold text-amber-700">₹ {formatCurrency(summary.payableBalance)}</span>
            </div>
          </div>

          {summary.payableBalance > 0 && (
            <form onSubmit={handleRecordPayment} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Record Payment to Supplier</h4>
              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label="Amount (₹)"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={summary.payableBalance}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={String(summary.payableBalance)}
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mode</label>
                  <Select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    options={PAYMENT_METHODS}
                  />
                </div>
              </div>
              <TextField
                label="Reference / UTR (Optional)"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="NEFT/UPI Ref"
              />
              <Button type="submit" variant="primary" size="sm" loading={payMutation.isPending} className="w-full">
                Pay Supplier
              </Button>
            </form>
          )}

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Purchase Bills ({ledger.purchases?.length || 0})
            </h4>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-56 overflow-y-auto">
              {(ledger.purchases || []).map((p) => (
                <div key={p._id} className="px-3 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900">#{p.purchaseNumber}</p>
                    <p className="text-[10px] text-slate-400">{new Date(p.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">₹ {formatCurrency(p.grandTotal)}</p>
                    <Badge variant={p.status === 'COMPLETED' ? (p.dueAmount > 0 ? 'warning' : 'success') : 'danger'}>
                      {p.status === 'COMPLETED' ? (p.dueAmount > 0 ? `Due ₹${formatCurrency(p.dueAmount)}` : 'Paid') : p.status}
                    </Badge>
                  </div>
                </div>
              ))}
              {(ledger.purchases || []).length === 0 && (
                <p className="p-4 text-center text-xs text-slate-400">No purchase bills yet.</p>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Settlement Payments ({ledger.payments?.length || 0})
            </h4>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-48 overflow-y-auto">
              {(ledger.payments || []).map((pay) => (
                <div key={pay._id} className="px-3 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">{pay.paymentMethod} {pay.referenceNumber ? `(${pay.referenceNumber})` : ''}</p>
                    <p className="text-[10px] text-slate-400">{new Date(pay.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <span className="font-bold text-emerald-700">₹ {formatCurrency(pay.amount)}</span>
                </div>
              ))}
              {(ledger.payments || []).length === 0 && (
                <p className="p-4 text-center text-xs text-slate-400">No settlement payments recorded.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default SupplierLedgerDrawer;
