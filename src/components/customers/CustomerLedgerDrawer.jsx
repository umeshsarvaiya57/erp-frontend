import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Phone,
  Mail,
  MapPin,
  Receipt,
  IndianRupee,
  Plus,
  Eye,
  CheckCircle2,
  CreditCard,
  History,
  Clock
} from 'lucide-react';
import { crmApi } from '../../api/crmApi';
import { useCustomerLedger, useCustomers } from '../../hooks/useCustomers';
import { useAuth } from '../../hooks/useAuth';
import { hasPermission } from '../../utils/permissions';
import { formatCurrency } from '../../utils/formatters';
import { Drawer } from '../ui/Drawer';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Loader } from '../ui/Loader';
import { TextField } from '../ui/TextField';
import { Select } from '../ui/Select';
import { toast } from '../ui/toast/toastService';

export const CustomerLedgerDrawer = ({ customerId, onClose }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [drawerTab, setDrawerTab] = useState('invoices');
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpType, setFollowUpType] = useState('CALL');
  const [followUpNotes, setFollowUpNotes] = useState('');

  const { ledger, isLoading, isError } = useCustomerLedger(customerId);
  const { recordPayment, isRecordingPayment } = useCustomers({}, { enabled: false });

  const { data: followUpsRes } = useQuery({
    queryKey: ['customer-followups', customerId],
    queryFn: () => crmApi.getCustomerFollowUps(customerId),
    enabled: Boolean(customerId) && drawerTab === 'followups',
  });
  const customerFollowUps = followUpsRes?.data || [];

  const createFollowUpMutation = useMutation({
    mutationFn: (payload) => crmApi.createFollowUp(payload),
    onSuccess: () => {
      toast.success('Customer follow-up scheduled!');
      setFollowUpDate('');
      setFollowUpNotes('');
      queryClient.invalidateQueries({ queryKey: ['customer-followups', customerId] });
      queryClient.invalidateQueries({ queryKey: ['crm-alerts'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to schedule follow-up.'),
  });

  const completeFollowUpMutation = useMutation({
    mutationFn: (id) => crmApi.updateFollowUpStatus(id, 'COMPLETED'),
    onSuccess: () => {
      toast.success('Follow-up marked completed.');
      queryClient.invalidateQueries({ queryKey: ['customer-followups', customerId] });
      queryClient.invalidateQueries({ queryKey: ['crm-alerts'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to update follow-up.'),
  });

  const canUpdateCustomer = hasPermission(user, 'customers.update');
  const canCreateSale = hasPermission(user, 'sales.create');

  const customer = ledger?.customer;
  const stats = ledger?.stats || {};
  const sales = ledger?.sales || [];
  const payments = ledger?.payments || [];
  const currentBalance = Number(stats.currentBalance ?? customer?.balance ?? 0);

  const handleRecordPayment = (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Please enter a valid payment amount greater than 0.');
      return;
    }
    if (numericAmount > currentBalance + 0.005) {
      toast.error(`Amount cannot exceed current due balance (₹${formatCurrency(currentBalance)}).`);
      return;
    }

    recordPayment(
      {
        id: customerId,
        data: {
          amount: numericAmount,
          paymentMethod,
          referenceNumber: referenceNumber.trim() || undefined,
          notes: notes.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          setAmount('');
          setReferenceNumber('');
          setNotes('');
          setShowPaymentForm(false);
          setDrawerTab('payments');
        },
      }
    );
  };

  return (
    <Drawer
      isOpen={Boolean(customerId)}
      onClose={() => {
        setShowPaymentForm(false);
        onClose();
      }}
      placement="right"
      widthClass="w-[580px] max-w-[95vw]"
      title={
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary-600" />
          <span className="font-bold text-slate-900">Customer Ledger &amp; History</span>
        </div>
      }
      footer={
        customer ? (
          <div className="flex items-center justify-between w-full gap-2 flex-wrap">
            {canUpdateCustomer && currentBalance > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                startIcon={<IndianRupee className="h-4 w-4 text-emerald-600" />}
                onClick={() => {
                  setAmount(currentBalance.toFixed(2));
                  setShowPaymentForm((prev) => !prev);
                }}
              >
                {showPaymentForm ? 'Hide Payment Form' : 'Receive Payment'}
              </Button>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Close
              </Button>
              {canCreateSale && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  startIcon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    onClose();
                    navigate(`/sales/new?customerId=${customer._id}`);
                  }}
                >
                  New Invoice
                </Button>
              )}
            </div>
          </div>
        ) : null
      }
    >
      {isLoading ? (
        <Loader />
      ) : isError || !customer ? (
        <div className="py-12 text-center text-slate-400 font-medium">
          Failed to load customer ledger.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Customer Profile Summary */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-base font-bold text-slate-900 leading-tight">{customer.name}</h4>
                <div className="flex items-center gap-3 flex-wrap mt-1 text-xs text-slate-600 font-medium">
                  <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-slate-400" /> {customer.mobile}</span>
                  {customer.email && <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-slate-400" /> {customer.email}</span>}
                </div>
              </div>
              <Badge variant={customer.isActive === false ? 'danger' : 'success'}>
                {customer.isActive === false ? 'Inactive' : 'Active'}
              </Badge>
            </div>
            {(customer.city || customer.state || customer.gstNumber) && (
              <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500 font-semibold pt-1 border-t border-slate-200/70">
                {(customer.city || customer.state) && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {[customer.city, customer.state].filter(Boolean).join(', ')}
                  </span>
                )}
                {customer.gstNumber && <span>GSTIN: {customer.gstNumber}</span>}
                {Number(customer.creditLimit || 0) > 0 && (
                  <span>Credit Limit: ₹{formatCurrency(customer.creditLimit)}</span>
                )}
              </div>
            )}
          </div>

          {/* KPI Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-white border border-slate-200 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Invoices</span>
              <span className="text-lg font-extrabold text-slate-900">{stats.totalInvoices ?? 0}</span>
            </div>
            <div className="p-3 bg-white border border-slate-200 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Billed</span>
              <span className="text-sm font-extrabold text-slate-900">₹{formatCurrency(stats.totalBilled)}</span>
            </div>
            <div className="p-3 bg-white border border-slate-200 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Collected</span>
              <span className="text-sm font-extrabold text-emerald-600">₹{formatCurrency(stats.totalPaymentsReceived)}</span>
            </div>
            <div className="p-3 bg-white border border-slate-200 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Current Due</span>
              <span className={`text-sm font-extrabold ${currentBalance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                ₹{formatCurrency(currentBalance)}
              </span>
            </div>
          </div>

          {/* Inline Receive Payment Form */}
          {showPaymentForm && currentBalance > 0 && (
            <form onSubmit={handleRecordPayment} className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-extrabold text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard className="h-4 w-4 text-emerald-600" /> Record Payment Received
                </h5>
                <span className="text-[11px] font-bold text-emerald-800">
                  Max Due: ₹{formatCurrency(currentBalance)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField
                  label="Amount (₹)"
                  name="paymentAmount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                />
                <Select
                  label="Payment Mode"
                  name="paymentMethod"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  options={[
                    { value: 'CASH', label: 'Cash' },
                    { value: 'UPI', label: 'UPI' },
                    { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                    { value: 'CARD', label: 'Card' },
                  ]}
                  required
                />
                <TextField
                  label="Ref / UTR No."
                  name="referenceNumber"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="Optional reference"
                />
                <TextField
                  label="Notes"
                  name="paymentNotes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Partial settlement"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowPaymentForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={isRecordingPayment} startIcon={<CheckCircle2 className="h-4 w-4" />}>
                  Save Payment
                </Button>
              </div>
            </form>
          )}

          {/* Drawer Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setDrawerTab('invoices')}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors ${
                drawerTab === 'invoices' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Invoices ({sales.length})
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('payments')}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors ${
                drawerTab === 'payments' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Payment History ({payments.length})
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('followups')}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-colors ${
                drawerTab === 'followups' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Follow-Ups
            </button>
          </div>

          {drawerTab === 'invoices' ? (
            <div className="space-y-2.5">
              {sales.map((sale) => (
                <div
                  key={sale._id}
                  className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3 hover:border-slate-300 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-slate-900">{sale.invoiceNumber}</span>
                      <Badge variant={sale.status === 'COMPLETED' ? 'success' : sale.status === 'CANCELLED' ? 'danger' : 'warning'}>
                        {sale.status}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>{new Date(sale.createdAt).toLocaleDateString()}</span>
                      <span>• {sale.paymentMethod}</span>
                      <span>• Paid: ₹{formatCurrency(sale.paidAmount)}</span>
                      {Number(sale.dueAmount || 0) > 0 && (
                        <span className="text-red-600 font-bold">• Due: ₹{formatCurrency(sale.dueAmount)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-extrabold text-slate-900">₹{formatCurrency(sale.grandTotal)}</span>
                    <Button
                      type="button"
                      variant="text"
                      size="sm"
                      startIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => {
                        onClose();
                        navigate(`/invoices/${sale._id}`);
                      }}
                    >
                      View
                    </Button>
                  </div>
                </div>
              ))}
              {sales.length === 0 && (
                <div className="py-10 text-center text-slate-400 text-xs font-medium flex flex-col items-center gap-2">
                  <Receipt className="h-8 w-8 text-slate-300" />
                  <span>No invoices billed to this customer yet.</span>
                </div>
              )}
            </div>
          ) : drawerTab === 'payments' ? (
            <div className="space-y-2.5">
              {payments.map((pay) => (
                <div
                  key={pay._id}
                  className="p-3 bg-white border border-slate-200 rounded-xl flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-emerald-700">+ ₹{formatCurrency(pay.amount)}</span>
                      <Badge variant="neutral">{pay.paymentMethod}</Badge>
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Balance: ₹{formatCurrency(pay.previousBalance)} → ₹{formatCurrency(pay.newBalance)}
                    </div>
                    {(pay.referenceNumber || pay.notes) && (
                      <div className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">
                        {[pay.referenceNumber ? `Ref: ${pay.referenceNumber}` : '', pay.notes].filter(Boolean).join(' • ')}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {new Date(pay.createdAt).toLocaleString()} • By {pay.receivedBy?.name || 'Staff'}
                    </div>
                  </div>
                </div>
              ))}
              {payments.length === 0 && (
                <div className="py-10 text-center text-slate-400 text-xs font-medium">
                  No due-balance payments recorded yet.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {hasPermission(user, 'crm.create') && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!followUpDate) return toast.error('Pick a follow-up date and time.');
                    createFollowUpMutation.mutate({
                      customerId,
                      type: followUpType,
                      scheduledDate: followUpDate,
                      notes: followUpNotes.trim() || undefined,
                    });
                  }}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="datetime-local"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <Select
                      value={followUpType}
                      onChange={(e) => setFollowUpType(e.target.value)}
                      options={[
                        { value: 'CALL', label: 'Call' },
                        { value: 'MEETING', label: 'Meeting' },
                        { value: 'EMAIL', label: 'Email' },
                        { value: 'OTHER', label: 'Payment Visit' },
                      ]}
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                      placeholder="Reminder note (e.g. Call for ₹5000 payment)..."
                      className="flex-1 h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <Button type="submit" size="sm" variant="primary" loading={createFollowUpMutation.isPending}>
                      Add
                    </Button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {customerFollowUps.map((f) => (
                  <div key={f._id} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant={f.status === 'COMPLETED' ? 'success' : f.status === 'CANCELLED' ? 'neutral' : 'warning'}>
                          {f.status}
                        </Badge>
                        <span className="font-bold text-slate-800">{f.type}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(f.scheduledDate).toLocaleString('en-IN')}
                      </p>
                      {f.notes && <p className="text-[11px] text-slate-600 mt-0.5">{f.notes}</p>}
                    </div>
                    {f.status === 'SCHEDULED' && hasPermission(user, 'crm.update') && (
                      <Button
                        type="button"
                        variant="text"
                        size="sm"
                        className="text-emerald-700 hover:bg-emerald-50 shrink-0"
                        onClick={() => completeFollowUpMutation.mutate(f._id)}
                      >
                        Done
                      </Button>
                    )}
                  </div>
                ))}
                {customerFollowUps.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-400">No follow-ups scheduled for this customer.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
};

export default CustomerLedgerDrawer;
