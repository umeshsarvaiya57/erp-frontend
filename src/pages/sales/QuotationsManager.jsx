import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, ArrowRightCircle, Trash2, Eye } from 'lucide-react';
import { quotationApi } from '../../api/quotationApi';
import { customerApi } from '../../api/customerApi';
import { productApi } from '../../api/productApi';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table } from '../../components/ui/Table';
import { FilterBar } from '../../components/ui/FilterBar';
import { Modal } from '../../components/ui/Modal';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { TextField } from '../../components/ui/TextField';
import { Pagination } from '../../components/ui/Pagination';
import { ActionIconButton } from '../../components/ui/ActionIconButton';
import { toast } from '../../components/ui/toast/toastService';

const STATUS_BADGE = {
  DRAFT: 'neutral',
  SENT: 'info',
  ACCEPTED: 'primary',
  CONVERTED: 'success',
  REJECTED: 'danger',
  EXPIRED: 'warning',
};

export const QuotationsManager = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ productId: '', quantity: 1, discount: 0 }]);

  const [convertTarget, setConvertTarget] = useState(null);
  const [paidAmount, setPaidAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('CASH');

  const { data: res, isLoading } = useQuery({
    queryKey: ['quotations', { page, search: debouncedSearch }],
    queryFn: () => quotationApi.getQuotations({ page, limit: 15, ...(debouncedSearch ? { search: debouncedSearch } : {}) }),
  });

  const { data: customersRes } = useQuery({
    queryKey: ['quotation-customers'],
    queryFn: () => customerApi.getCustomers({ page: 1, limit: 100 }),
    enabled: isCreateOpen,
  });

  const { data: productsRes } = useQuery({
    queryKey: ['quotation-products'],
    queryFn: () => productApi.getProducts({ page: 1, limit: 100 }),
    enabled: isCreateOpen,
  });

  const quotations = res?.data || [];
  const pagination = res?.pagination || { page: 1, totalPages: 1, total: 0 };
  const customers = customersRes?.data || [];
  const products = productsRes?.data || [];
  const productMap = useMemo(() => new Map(products.map((p) => [p._id, p])), [products]);

  const estimateTotal = useMemo(() => {
    return items.reduce((sum, line) => {
      const p = productMap.get(line.productId);
      if (!p) return sum;
      const qty = Math.max(0, Number(line.quantity || 0));
      const disc = Math.max(0, Number(line.discount || 0));
      const taxable = Math.max(0, (Number(p.sellingPrice || 0) - disc) * qty);
      const gst = taxable * (Number(p.gstRate || 0) / 100);
      return sum + taxable + gst;
    }, 0);
  }, [items, productMap]);

  const createMutation = useMutation({
    mutationFn: quotationApi.createQuotation,
    onSuccess: (r) => {
      toast.success(r.message || 'Quotation created.');
      setIsCreateOpen(false);
      setCustomerId('');
      setValidUntil('');
      setNotes('');
      setItems([{ productId: '', quantity: 1, discount: 0 }]);
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to create quotation.'),
  });

  const convertMutation = useMutation({
    mutationFn: ({ id, payload }) => quotationApi.convertToSale(id, payload),
    onSuccess: (r) => {
      toast.success(r.message || 'Converted to invoice!');
      const saleId = r.data?.sale?._id;
      setConvertTarget(null);
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      if (saleId) navigate(`/invoices/${saleId}`);
    },
    onError: (err) => toast.error(err.message || 'Failed to convert quotation.'),
  });

  const deleteMutation = useMutation({
    mutationFn: quotationApi.deleteQuotation,
    onSuccess: () => {
      toast.success('Quotation deleted.');
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to delete quotation.'),
  });

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!customerId) return toast.error('Select a customer.');
    const cleanItems = items
      .filter((i) => i.productId)
      .map((i) => ({ productId: i.productId, quantity: Number(i.quantity || 1), discount: Number(i.discount || 0) }));
    if (cleanItems.length === 0) return toast.error('Add at least one product.');
    createMutation.mutate({ customerId, validUntil: validUntil || undefined, notes: notes.trim() || undefined, items: cleanItems });
  };

  const updateLine = (idx, field, value) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap select-none">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 leading-none">Quotations &amp; Estimates</h1>
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider block mt-1">
              Share estimates without deducting stock — convert to invoice in 1 click
            </span>
          </div>
        </div>
        <Button variant="primary" startIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
          New Quotation
        </Button>
      </div>

      <FilterBar>
        <SearchInput
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search quotation #, customer name, or mobile..."
          className="sm:max-w-md"
        />
      </FilterBar>

      <Table
        headers={['Quote #', 'Customer', 'Estimate Total', 'Valid Until', 'Status', 'Created', 'Actions']}
        loading={isLoading}
      >
        {quotations.map((q) => (
          <tr key={q._id} className="hover:bg-slate-50 transition-colors">
            <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900">{q.quotationNumber}</td>
            <td className="px-6 py-4 whitespace-nowrap">
              <div className="font-semibold text-sm text-slate-800">{q.customerId?.name || '-'}</div>
              <div className="text-[11px] text-slate-400">{q.customerId?.mobile || ''}</div>
            </td>
            <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900">₹ {formatCurrency(q.grandTotal)}</td>
            <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
              {q.validUntil ? new Date(q.validUntil).toLocaleDateString('en-IN') : '-'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <Badge variant={STATUS_BADGE[q.status] || 'neutral'}>{q.status}</Badge>
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
              {new Date(q.createdAt).toLocaleDateString('en-IN')}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <div className="flex items-center gap-1.5">
                {q.status === 'CONVERTED' && q.convertedSaleId ? (
                  <ActionIconButton variant="view" label="View Invoice" onClick={() => navigate(`/invoices/${q.convertedSaleId}`)} />
                ) : (
                  <>
                    <ActionIconButton
                      variant="convert"
                      label="Convert to Bill"
                      onClick={() => {
                        setConvertTarget(q);
                        setPaidAmount(String(q.grandTotal || 0));
                        setPaymentMethod('CASH');
                      }}
                    />
                    <ActionIconButton
                      variant="delete"
                      label="Delete Quotation"
                      onClick={() => confirm(`Delete ${q.quotationNumber}?`) && deleteMutation.mutate(q._id)}
                    />
                  </>
                )}
              </div>
            </td>
          </tr>
        ))}
        {quotations.length === 0 && !isLoading && (
          <tr>
            <td colSpan="7" className="px-6 py-12 text-center text-slate-400">
              No quotations yet. Click "New Quotation" to create an estimate.
            </td>
          </tr>
        )}
      </Table>

      <Pagination page={page} totalPages={pagination.totalPages || 1} onPageChange={setPage} limit={15} total={pagination.total || 0} />

      {/* Create Quotation Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Quotation / Estimate"
        size="xl"
        footer={
          <>
            <span className="mr-auto text-sm font-bold text-slate-900">Est. Total: ₹ {formatCurrency(estimateTotal)}</span>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button variant="primary" loading={createMutation.isPending} onClick={handleCreateSubmit}>Save Quotation</Button>
          </>
        }
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Customer *</label>
              <Select
                placeholder="Select customer"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                options={customers.map((c) => ({ value: c._id, label: `${c.name} (${c.mobile})` }))}
              />
            </div>
            <TextField label="Valid Until (Optional)" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Quoted Items</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setItems((prev) => [...prev, { productId: '', quantity: 1, discount: 0 }])}
              >
                + Add Item
              </Button>
            </div>
            {items.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-6">
                  <Select
                    placeholder="Pick product"
                    value={line.productId}
                    onChange={(e) => updateLine(idx, 'productId', e.target.value)}
                    options={products.map((p) => ({ value: p._id, label: `${p.name} (₹${p.sellingPrice})` }))}
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    min="1"
                    value={line.quantity}
                    onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
                    className="w-full h-10 px-2.5 text-sm border border-slate-200 rounded-xl"
                    placeholder="Qty"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.discount}
                    onChange={(e) => updateLine(idx, 'discount', e.target.value)}
                    className="w-full h-10 px-2.5 text-sm border border-slate-200 rounded-xl"
                    placeholder="Disc/unit"
                  />
                </div>
                <div className="col-span-1 text-right">
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <TextField label="Notes / Terms (Optional)" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery timeframe, quote notes..." />
        </form>
      </Modal>

      {/* Convert to Sale Invoice Modal */}
      <Modal
        isOpen={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title={convertTarget ? `Convert ${convertTarget.quotationNumber} to Invoice` : 'Convert to Invoice'}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setConvertTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              loading={convertMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() =>
                convertMutation.mutate({
                  id: convertTarget._id,
                  payload: { paidAmount: Number(paidAmount || 0), paymentMethod },
                })
              }
            >
              Generate Invoice
            </Button>
          </>
        }
      >
        {convertTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              Invoice Total: <b>₹ {formatCurrency(convertTarget.grandTotal)}</b> for <b>{convertTarget.customerId?.name}</b>. Stock will be deducted automatically.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Amount Paid Now (₹)" type="number" min="0" max={convertTarget.grandTotal} step="0.01" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Payment Mode</label>
                <Select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  options={[
                    { value: 'CASH', label: 'Cash' },
                    { value: 'UPI', label: 'UPI' },
                    { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                    { value: 'CARD', label: 'Card' },
                    { value: 'CREDIT', label: 'Credit' },
                  ]}
                />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default QuotationsManager;
