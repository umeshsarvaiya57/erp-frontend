import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Plus, Printer, RefreshCw, Eye, RotateCcw } from 'lucide-react';
import { useSales } from '../../hooks/useSales';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/formatters';
import { Table } from '../../components/ui/Table';
import { FilterBar } from '../../components/ui/FilterBar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { SearchInput } from '../../components/ui/SearchInput';
import { Pagination } from '../../components/ui/Pagination';
import { useAuth } from '../../hooks/useAuth';
import { WhatsAppShareModal } from '../../components/sales/WhatsAppShareModal';
import { PartialReturnModal } from '../../components/sales/PartialReturnModal';
import { ActionIconButton } from '../../components/ui/ActionIconButton';

export const SalesList = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [selectedSaleForWhatsApp, setSelectedSaleForWhatsApp] = useState(null);
  const [selectedSaleForReturn, setSelectedSaleForReturn] = useState(null);

  const { sales, pagination, isLoading, cancelSale, cancellingId } = useSales({
    page,
    limit: 10,
    search: debouncedSearch,
  });

  const handleCancelInvoice = (id, invoiceNo) => {
    if (confirm(`Are you sure you want to cancel and reverse Invoice ${invoiceNo}? This action is irreversible and restores stock levels.`)) {
      cancelSale(id);
    }
  };

  const getStatusBadge = (status) => {
    if (status === 'COMPLETED') return <Badge variant="success">Completed</Badge>;
    if (status === 'CANCELLED') return <Badge variant="danger">Cancelled</Badge>;
    return <Badge variant="warning">{status}</Badge>;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap select-none">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-6 w-6 text-slate-500" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 leading-none">Sales Invoices</h1>
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider block mt-1">View and manage customer billings</span>
          </div>
        </div>
        <Button
          variant="primary"
          startIcon={<Plus className="h-4 w-4" />}
          onClick={() => navigate('/sales/new')}
        >
          New Sales Invoice
        </Button>
      </div>

      <FilterBar>
        <SearchInput
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search Invoice No, Customer Name, or Mobile..."
          className="sm:max-w-md"
        />
      </FilterBar>

      <Table
        headers={['Invoice No', 'Customer Name', 'Grand Total', 'Paid', 'Due Amount', 'Payment', 'Status', 'Date', 'Actions']}
        loading={isLoading}
      >
        {sales.map((sale) => (
          <tr key={sale._id} className="hover:bg-slate-50 transition-colors">
            <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900">
              {sale.invoiceNumber}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <div className="flex flex-col">
                <span className="font-semibold text-slate-900 text-sm leading-snug">{sale.customerId?.name || 'Walk-in Customer'}</span>
                <span className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">{sale.customerId?.mobile || '-'}</span>
              </div>
            </td>
            <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-900">
              ₹ {formatCurrency(sale.grandTotal)}
            </td>
            <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-600">
              ₹ {formatCurrency(sale.paidAmount)}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              {Number(sale.dueAmount || 0) > 0 ? (
                <span className="font-bold text-red-500">₹ {formatCurrency(sale.dueAmount)}</span>
              ) : (
                <span className="font-medium text-slate-400">-</span>
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-bold">
              {sale.paymentMethod}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              {getStatusBadge(sale.status)}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-medium">
              {new Date(sale.createdAt).toLocaleDateString()}
            </td>
            <td className="px-6 py-4 whitespace-nowrap">
              <div className="flex items-center gap-1.5">
                <ActionIconButton variant="view" label="View Invoice" onClick={() => navigate(`/invoices/${sale._id}`)} />
                <ActionIconButton variant="whatsapp" label="Send on WhatsApp" onClick={() => setSelectedSaleForWhatsApp(sale)} />
                <ActionIconButton variant="print" label="Print Invoice" onClick={() => navigate(`/invoices/${sale._id}?print=true`)} />
                {sale.status === 'COMPLETED' && (
                  <>
                    <ActionIconButton variant="creditNote" label="Partial Return / Credit Note" onClick={() => setSelectedSaleForReturn(sale)} />
                    <ActionIconButton variant="cancel" label="Cancel Invoice" loading={cancellingId === sale._id} onClick={() => handleCancelInvoice(sale._id, sale.invoiceNumber)} />
                  </>
                )}
              </div>
            </td>
          </tr>
        ))}
        {sales.length === 0 && !isLoading && (
          <tr>
            <td colSpan="9" className="px-6 py-12 text-center text-slate-400 font-medium">
              No sales invoices found. Click "New Sales Invoice" to build one.
            </td>
          </tr>
        )}
      </Table>

      <Pagination
        page={page}
        totalPages={pagination?.totalPages || 1}
        onPageChange={(p) => setPage(p)}
        limit={10}
        total={pagination?.total || 0}
      />

      {/* WhatsApp Share Modal */}
      <WhatsAppShareModal
        isOpen={!!selectedSaleForWhatsApp}
        onClose={() => setSelectedSaleForWhatsApp(null)}
        sale={selectedSaleForWhatsApp}
        business={selectedSaleForWhatsApp?.businessId || user?.business}
      />

      {/* Partial Return / Credit Note Modal */}
      <PartialReturnModal
        sale={selectedSaleForReturn}
        onClose={() => setSelectedSaleForReturn(null)}
      />
    </div>
  );
};

export default SalesList;

