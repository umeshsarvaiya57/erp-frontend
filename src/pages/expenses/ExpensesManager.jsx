import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Wallet, Plus, Edit, Trash2, Calendar, TrendingDown } from 'lucide-react';
import { expenseApi } from '../../api/expenseApi';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/formatters';
import { Card } from '../../components/ui/Card';
import { FilterBar } from '../../components/ui/FilterBar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table } from '../../components/ui/Table';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { Pagination } from '../../components/ui/Pagination';
import { Modal } from '../../components/ui/Modal';
import { TextField } from '../../components/ui/TextField';
import { ActionIconButton } from '../../components/ui/ActionIconButton';
import { toast } from '../../components/ui/toast/toastService';

const CATEGORIES = [
  { value: 'RENT', label: 'Rent' },
  { value: 'SALARY', label: 'Salary' },
  { value: 'ELECTRICITY', label: 'Electricity / Utilities' },
  { value: 'TRANSPORT', label: 'Transport / Freight' },
  { value: 'MARKETING', label: 'Marketing / Ads' },
  { value: 'MAINTENANCE', label: 'Maintenance / Repair' },
  { value: 'OFFICE_SUPPLIES', label: 'Office Supplies' },
  { value: 'MISC', label: 'Miscellaneous' },
];

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CARD', label: 'Card' },
];

const todayIso = () => new Date().toISOString().slice(0, 10);

const emptyForm = {
  title: '',
  category: 'MISC',
  amount: '',
  paymentMethod: 'CASH',
  expenseDate: todayIso(),
  referenceNumber: '',
  notes: '',
};

export const ExpensesManager = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const { data: res, isLoading } = useQuery({
    queryKey: ['expenses', { page, search: debouncedSearch, category, paymentMethod, startDate, endDate }],
    queryFn: () =>
      expenseApi.getExpenses({
        page,
        limit: 15,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(category ? { category } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
  });

  const expenses = res?.data || [];
  const summary = res?.summary || { totalAmount: 0, count: 0, byCategory: [] };
  const pagination = res?.pagination || { page: 1, totalPages: 1, total: 0 };

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['reports'] });
    queryClient.invalidateQueries({ queryKey: ['daybook'] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingExpense ? expenseApi.updateExpense(editingExpense._id, payload) : expenseApi.createExpense(payload),
    onSuccess: (r) => {
      toast.success(r.message || 'Expense saved.');
      setIsModalOpen(false);
      setEditingExpense(null);
      setForm(emptyForm);
      invalidate();
    },
    onError: (err) => toast.error(err.message || 'Failed to save expense.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => expenseApi.deleteExpense(id),
    onSuccess: () => {
      toast.success('Expense deleted.');
      invalidate();
    },
    onError: (err) => toast.error(err.message || 'Failed to delete expense.'),
  });

  const openCreate = () => {
    setEditingExpense(null);
    setForm({ ...emptyForm, expenseDate: todayIso() });
    setIsModalOpen(true);
  };

  const openEdit = (exp) => {
    setEditingExpense(exp);
    setForm({
      title: exp.title || '',
      category: exp.category || 'MISC',
      amount: String(exp.amount ?? ''),
      paymentMethod: exp.paymentMethod || 'CASH',
      expenseDate: exp.expenseDate ? new Date(exp.expenseDate).toISOString().slice(0, 10) : todayIso(),
      referenceNumber: exp.referenceNumber || '',
      notes: exp.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Expense title is required.');
    const amt = Number(form.amount);
    if (!Number.isFinite(amt) || amt <= 0) return toast.error('Enter a valid amount > 0.');
    saveMutation.mutate({
      ...form,
      title: form.title.trim(),
      amount: amt,
    });
  };

  const handleDelete = (exp) => {
    if (confirm(`Delete expense "${exp.title}" (₹${formatCurrency(exp.amount)})?`)) {
      deleteMutation.mutate(exp._id);
    }
  };

  const topCategory = summary.byCategory?.[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap select-none">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 leading-none">Business Expenses</h1>
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider block mt-1">
              Track rent, salaries, electricity &amp; daily spend for true net profit
            </span>
          </div>
        </div>
        <Button variant="primary" startIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Add Expense
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card bodyClassName="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600">
            <TrendingDown className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Expenses</span>
            <p className="text-xl font-bold text-slate-900">₹ {formatCurrency(summary.totalAmount)}</p>
          </div>
        </Card>

        <Card bodyClassName="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-slate-100 text-slate-600">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Entries Recorded</span>
            <p className="text-xl font-bold text-slate-900">{summary.count}</p>
          </div>
        </Card>

        <Card bodyClassName="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Top Category</span>
            <p className="text-base font-bold text-slate-900">
              {topCategory ? `${topCategory.category.replace('_', ' ')} (₹${formatCurrency(topCategory.amount)})` : '—'}
            </p>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <FilterBar className="lg:flex-nowrap">
        <SearchInput
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search title, reference, or note..."
          className="w-full lg:flex-1 lg:min-w-[200px]"
        />
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap gap-2 items-center w-full lg:w-auto">
          <Select
            size="sm"
            placeholder="All Categories"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            options={CATEGORIES}
            className="w-full sm:w-40"
          />
          <Select
            size="sm"
            placeholder="All Modes"
            value={paymentMethod}
            onChange={(e) => { setPaymentMethod(e.target.value); setPage(1); }}
            options={PAYMENT_METHODS}
            className="w-full sm:w-32"
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            className="h-9 w-full sm:w-auto px-2.5 text-[13px] text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm hover:border-slate-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
            aria-label="Start date"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
            className="h-9 w-full sm:w-auto px-2.5 text-[13px] text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm hover:border-slate-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
            aria-label="End date"
          />
        </div>
      </FilterBar>

      {/* Expenses Table */}
      <Table
        headers={['Date', 'Expense Title', 'Category', 'Mode', 'Reference', 'Amount', 'Actions']}
        loading={isLoading}
      >
        {expenses.map((exp) => (
          <tr key={exp._id} className="hover:bg-slate-50 transition-colors">
            <td className="px-6 py-4 whitespace-nowrap text-xs font-medium text-slate-600">
              {new Date(exp.expenseDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </td>
            <td className="px-6 py-4">
              <div className="font-semibold text-sm text-slate-900">{exp.title}</div>
              {exp.notes && <div className="text-[11px] text-slate-400 truncate max-w-xs">{exp.notes}</div>}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <Badge variant="neutral">{exp.category.replace('_', ' ')}</Badge>
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-xs font-semibold text-slate-600">
              {exp.paymentMethod}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
              {exp.referenceNumber || '-'}
            </td>
            <td className="px-6 py-4 whitespace-nowrap font-bold text-rose-600">
              ₹ {formatCurrency(exp.amount)}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <div className="flex items-center gap-1.5">
                <ActionIconButton variant="edit" label="Edit Expense" onClick={() => openEdit(exp)} />
                <ActionIconButton variant="delete" label="Delete Expense" onClick={() => handleDelete(exp)} />
              </div>
            </td>
          </tr>
        ))}
        {expenses.length === 0 && !isLoading && (
          <tr>
            <td colSpan="7" className="px-6 py-12 text-center text-slate-400 font-medium">
              No expenses recorded yet. Click "Add Expense" to log shop rent, salary, bills, or daily costs.
            </td>
          </tr>
        )}
      </Table>

      <Pagination
        page={page}
        totalPages={pagination.totalPages || 1}
        onPageChange={setPage}
        limit={15}
        total={pagination.total || 0}
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExpense ? 'Edit Expense' : 'Record New Expense'}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button variant="primary" loading={saveMutation.isPending} onClick={handleSubmit}>
              {editingExpense ? 'Update Expense' : 'Save Expense'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <TextField
            label="Expense Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Shop Rent - January"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category *</label>
              <Select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                options={CATEGORIES}
              />
            </div>
            <TextField
              label="Amount (₹) *"
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0.00"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Payment Mode *</label>
              <Select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                options={PAYMENT_METHODS}
              />
            </div>
            <TextField
              label="Date *"
              type="date"
              value={form.expenseDate}
              onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
            />
          </div>
          <TextField
            label="Reference / Bill No (Optional)"
            value={form.referenceNumber}
            onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
            placeholder="e.g. UPI-12345 / Bill #44"
          />
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Notes (Optional)</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Any additional details..."
              className="w-full p-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ExpensesManager;
