import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, IndianRupee, Percent, TrendingDown, ArrowDownLeft, ArrowUpRight, BookOpen, Download, FileSpreadsheet } from 'lucide-react';
import { toast } from '../../components/ui/toast/toastService';
import { useReports } from '../../hooks/useReports';
import { reportApi } from '../../api/reportApi';
import { formatCurrency } from '../../utils/formatters';
import { Card } from '../../components/ui/Card';
import { PageContentSkeleton } from '../../components/ui/Skeleton';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { TableEmptyRow } from '../../components/ui/Table';
import { Pagination } from '../../components/ui/Pagination';

const todayIso = () => new Date().toISOString().slice(0, 10);

export const BusinessReports = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [daybookDate, setDaybookDate] = useState(todayIso());
  const [daybookPage, setDaybookPage] = useState(1);
  const [hsnPage, setHsnPage] = useState(1);

  const { financialReport, isLoading } = useReports({
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  });

  const { data: daybookRes, isLoading: isDaybookLoading } = useQuery({
    queryKey: ['daybook', daybookDate],
    queryFn: () => reportApi.getDaybook(daybookDate),
    enabled: activeTab === 'daybook',
  });

  const { data: gstr1Res, isLoading: isGstr1Loading } = useQuery({
    queryKey: ['gstr1', startDate, endDate],
    queryFn: () => reportApi.getGstr1({ ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) }),
    enabled: activeTab === 'gstr1',
  });

  const triggerCsvDownload = (blobData, filename) => {
    const blob = blobData instanceof Blob ? blobData : new Blob([blobData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadGstr1 = async (type) => {
    try {
      const data = await reportApi.downloadGstr1Csv({
        type,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      });
      triggerCsvDownload(data, type === 'hsn' ? 'gstr1-hsn-summary.csv' : 'gstr1-invoices.csv');
      toast.success(`Downloaded ${type === 'hsn' ? 'HSN Summary' : 'GSTR-1 Invoices'} CSV`);
    } catch (err) {
      toast.error(err.message || 'Failed to download CSV.');
    }
  };

  const handleExportEntity = async (entity) => {
    try {
      const data = await reportApi.downloadEntityCsv(entity);
      triggerCsvDownload(data, `${entity}-export.csv`);
      toast.success(`Exported ${entity} CSV`);
    } catch (err) {
      toast.error(err.message || 'Failed to export CSV.');
    }
  };

  if (isLoading && activeTab === 'overview') {
    return <PageContentSkeleton />;
  }

  const salesSummary = financialReport?.salesSummary || {};
  const purchasesSummary = financialReport?.purchasesSummary || {};
  const expensesSummary = financialReport?.expensesSummary || { totalExpenses: 0, count: 0, byCategory: [] };
  const gstPayableSummary = financialReport?.gstPayableSummary || {};
  const profitSummary = financialReport?.profitSummary || {};

  const daybook = daybookRes?.data || { entries: [], summary: { totalIn: 0, totalOut: 0, netCashFlow: 0, byMethod: {} } };
  const netProfit = profitSummary?.netProfit ?? ((profitSummary?.grossProfit || 0) - (expensesSummary?.totalExpenses || 0));
  const REPORT_PAGE_SIZE = 10;
  const daybookEntries = daybook.entries || [];
  const daybookTotalPages = Math.max(1, Math.ceil(daybookEntries.length / REPORT_PAGE_SIZE));
  const safeDaybookPage = Math.min(daybookPage, daybookTotalPages);
  const pagedDaybookEntries = daybookEntries.slice((safeDaybookPage - 1) * REPORT_PAGE_SIZE, safeDaybookPage * REPORT_PAGE_SIZE);
  const hsnEntries = gstr1Res?.data?.hsnSummary || [];
  const hsnTotalPages = Math.max(1, Math.ceil(hsnEntries.length / REPORT_PAGE_SIZE));
  const safeHsnPage = Math.min(hsnPage, hsnTotalPages);
  const pagedHsnEntries = hsnEntries.slice((safeHsnPage - 1) * REPORT_PAGE_SIZE, safeHsnPage * REPORT_PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap select-none">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-slate-500" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 leading-none">Financial, Daybook &amp; GST Reports</h1>
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider block mt-1">
              {profitSummary?.basis === 'COGS' ? 'COGS-based Gross Profit, Expenses & True Net Profit' : 'Ex-Tax Cash Flow, Expenses & GST Summary'}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'overview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Profit &amp; GST Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('daybook')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all inline-flex items-center gap-1.5 ${
              activeTab === 'daybook' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Daily Daybook
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gstr1')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all inline-flex items-center gap-1.5 ${
              activeTab === 'gstr1' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            GSTR-1 &amp; Exports
          </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="flex flex-wrap items-center gap-2 justify-start sm:justify-end">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9 flex-1 sm:flex-none min-w-[130px] px-2.5 text-[13px] text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              aria-label="Start date"
            />
            <span className="text-xs text-slate-400 font-medium">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9 flex-1 sm:flex-none min-w-[130px] px-2.5 text-[13px] text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              aria-label="End date"
            />
            {(startDate || endDate) && (
              <Button variant="outline" size="sm" onClick={() => { setStartDate(''); setEndDate(''); }}>
                Clear
              </Button>
            )}
          </div>

          {/* Profitability + Expenses KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card bodyClassName="flex items-center gap-3.5">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <IndianRupee className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  {profitSummary?.basis === 'COGS' ? 'Gross Profit' : 'Operating Flow'}
                </span>
                <span className="text-lg font-bold text-slate-950">₹ {formatCurrency(profitSummary?.grossProfit)}</span>
                <span className="block text-[10px] text-slate-400 font-semibold">Margin: {profitSummary?.margin ?? 0}%</span>
              </div>
            </Card>

            <Card bodyClassName="flex items-center gap-3.5">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                <TrendingDown className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Operating Expenses</span>
                <span className="text-lg font-bold text-rose-600">₹ {formatCurrency(expensesSummary?.totalExpenses)}</span>
                <span className="block text-[10px] text-slate-400 font-semibold">{expensesSummary?.count || 0} entries</span>
              </div>
            </Card>

            <Card bodyClassName="flex items-center gap-3.5">
              <div className={`p-3 rounded-xl ${netProfit >= 0 ? 'bg-indigo-50 text-indigo-600' : 'bg-red-50 text-red-600'}`}>
                <IndianRupee className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">True Net Profit</span>
                <span className={`text-lg font-bold ${netProfit >= 0 ? 'text-indigo-700' : 'text-red-600'}`}>
                  ₹ {formatCurrency(netProfit)}
                </span>
                <span className="block text-[10px] text-slate-400 font-semibold">Gross − Expenses</span>
              </div>
            </Card>

            <Card bodyClassName="flex items-center gap-3.5">
              <div className="p-3 bg-slate-100 text-slate-600 rounded-xl">
                <Percent className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Net Margin</span>
                <span className="text-lg font-bold text-slate-950">{profitSummary?.netMargin ?? 0} %</span>
                <span className="block text-[10px] text-slate-400 font-semibold">After expenses</span>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card title="GST Return Summary" subtitle="Net liability logs (completed orders only)" className="lg:col-span-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-1 select-none">
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">GST Output Tax (Collected)</span>
                  <span className="text-lg font-bold text-slate-900">₹ {formatCurrency(salesSummary?.gstCollected)}</span>
                  <p className="text-[10px] text-slate-400 leading-snug">Tax collected on client invoice billings</p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">GST Input Tax Credit (ITC)</span>
                  <span className="text-lg font-bold text-slate-900">₹ {formatCurrency(purchasesSummary?.gstPaid)}</span>
                  <p className="text-[10px] text-slate-400 leading-snug">Tax credit claimed on supply purchases</p>
                </div>

                <div className="space-y-1.5 border-t sm:border-t-0 sm:border-l border-slate-100 pt-4 sm:pt-0 sm:pl-6">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Net Tax Payable</span>
                  <h3 className={`text-lg font-bold ${gstPayableSummary?.isCredit ? 'text-emerald-600' : 'text-red-500'}`}>
                    ₹ {formatCurrency(gstPayableSummary?.netPayable)}
                  </h3>
                  <Badge variant={gstPayableSummary?.isCredit ? 'success' : 'danger'} className="text-[9px] uppercase">
                    {gstPayableSummary?.isCredit ? 'Tax Credit' : 'Liability'}
                  </Badge>
                </div>
              </div>
            </Card>

            <Card title="Expenses by Category" subtitle="Breakdown for selected range">
              <div className="space-y-2.5 text-xs">
                {(expensesSummary.byCategory || []).map((c) => (
                  <div key={c.category} className="flex items-center justify-between font-semibold">
                    <span className="text-slate-600">{c.category.replace('_', ' ')} ({c.count})</span>
                    <span className="text-rose-600">₹ {formatCurrency(c.amount)}</span>
                  </div>
                ))}
                {(expensesSummary.byCategory || []).length === 0 && (
                  <p className="text-slate-400 text-center py-4">No expenses logged in this period.</p>
                )}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Sales Billings breakdown" subtitle="CGST, SGST, IGST totals collected">
              <div className="space-y-3.5 select-none text-xs">
                <div className="flex justify-between font-semibold text-slate-500">
                  <span>Total sales revenue (Excl. Tax)</span>
                  <span>₹ {formatCurrency(salesSummary.revenue)}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-500 pl-2">
                  <span>CGST collected</span>
                  <span>₹ {formatCurrency(salesSummary.cgst)}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-500 pl-2">
                  <span>SGST collected</span>
                  <span>₹ {formatCurrency(salesSummary.sgst)}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-500 pl-2">
                  <span>IGST collected</span>
                  <span>₹ {formatCurrency(salesSummary.igst)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-800 text-sm pt-2.5 border-t border-dashed border-slate-200">
                  <span>Grand Total Collections (Incl. Tax)</span>
                  <span>₹ {formatCurrency(salesSummary.grossSales ?? salesSummary.revenue)}</span>
                </div>
              </div>
            </Card>

            <Card title="Supply Procurement breakdown" subtitle="CGST, SGST, IGST input credits claimed">
              <div className="space-y-3.5 select-none text-xs">
                <div className="flex justify-between font-semibold text-slate-500">
                  <span>Total supply cost (Excl. Tax)</span>
                  <span>₹ {formatCurrency(purchasesSummary.expenditure)}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-500 pl-2">
                  <span>CGST input credit</span>
                  <span>₹ {formatCurrency(purchasesSummary.cgst)}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-500 pl-2">
                  <span>SGST input credit</span>
                  <span>₹ {formatCurrency(purchasesSummary.sgst)}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-500 pl-2">
                  <span>IGST input credit</span>
                  <span>₹ {formatCurrency(purchasesSummary.igst)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-800 text-sm pt-2.5 border-t border-dashed border-slate-200">
                  <span>Grand Total Expenditures (Incl. Tax)</span>
                  <span>₹ {formatCurrency(purchasesSummary.grossPurchases ?? purchasesSummary.expenditure)}</span>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}

      {activeTab === 'daybook' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <p className="text-xs font-semibold text-slate-500">
              All cash &amp; bank movements for a single day (Sales, Due Collections, Purchases, Expenses)
            </p>
            <input
              type="date"
              value={daybookDate}
              onChange={(e) => {
                setDaybookDate(e.target.value);
                setDaybookPage(1);
              }}
              className="h-9 w-full sm:w-auto px-2.5 text-[13px] text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              aria-label="Daybook date"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card bodyClassName="flex items-center gap-3.5">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <ArrowDownLeft className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Money In</span>
                <p className="text-xl font-bold text-emerald-700">₹ {formatCurrency(daybook.summary?.totalIn)}</p>
              </div>
            </Card>
            <Card bodyClassName="flex items-center gap-3.5">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                <ArrowUpRight className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Money Out</span>
                <p className="text-xl font-bold text-rose-600">₹ {formatCurrency(daybook.summary?.totalOut)}</p>
              </div>
            </Card>
            <Card bodyClassName="flex items-center gap-3.5">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <IndianRupee className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Net Cash Flow</span>
                <p className={`text-xl font-bold ${(daybook.summary?.netCashFlow || 0) >= 0 ? 'text-indigo-700' : 'text-red-600'}`}>
                  ₹ {formatCurrency(daybook.summary?.netCashFlow)}
                </p>
              </div>
            </Card>
          </div>

          {/* Payment Mode Summary */}
          <Card title="Mode-wise Cashbook Summary" bodyClassName="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {['CASH', 'UPI', 'BANK_TRANSFER', 'CARD'].map((m) => {
              const row = daybook.summary?.byMethod?.[m] || { in: 0, out: 0, net: 0 };
              return (
                <div key={m} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <span className="font-bold text-slate-700">{m.replace('_', ' ')}</span>
                  <div className="flex justify-between text-emerald-700"><span>In</span><span>₹{formatCurrency(row.in)}</span></div>
                  <div className="flex justify-between text-rose-600"><span>Out</span><span>₹{formatCurrency(row.out)}</span></div>
                  <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Net</span><span>₹{formatCurrency(row.net)}</span>
                  </div>
                </div>
              );
            })}
          </Card>

          <Card title={`Daybook Entries (${daybook.entries?.length || 0})`} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-6">Time</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Party / Category</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4 text-right">In (₹)</th>
                    <th className="py-3 px-6 text-right">Out (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isDaybookLoading && (
                    <tr><td colSpan="7" className="py-10 text-center text-slate-400">Loading daybook...</td></tr>
                  )}
                  {!isDaybookLoading && pagedDaybookEntries.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="py-3 px-6 text-slate-500 whitespace-nowrap">
                        {new Date(e.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge variant={e.inAmount > 0 ? 'success' : 'danger'}>{e.type.replace('_', ' ')}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{e.title}</div>
                        {e.note && <div className="text-[10px] text-slate-400">{e.note}</div>}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{e.party}</td>
                      <td className="py-3 px-4 text-slate-500 font-semibold">{e.paymentMethod}</td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-700">
                        {e.inAmount > 0 ? `₹ ${formatCurrency(e.inAmount)}` : '-'}
                      </td>
                      <td className="py-3 px-6 text-right font-bold text-rose-600">
                        {e.outAmount > 0 ? `₹ ${formatCurrency(e.outAmount)}` : '-'}
                      </td>
                    </tr>
                  ))}
                  {!isDaybookLoading && daybookEntries.length === 0 && (
                    <TableEmptyRow
                    colSpan={7}
                    title={`No transactions recorded on ${daybookDate}`}
                    description="Sales, collections, purchases, and expenses for this day will appear here."
                    compact
                  />
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={safeDaybookPage}
              totalPages={daybookTotalPages}
              onPageChange={(p) => setDaybookPage(p)}
              limit={REPORT_PAGE_SIZE}
              total={daybookEntries.length}
              className="rounded-none rounded-b-2xl border-0 border-t border-slate-100 shadow-none"
            />
          </Card>
        </div>
      )}

      {activeTab === 'gstr1' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setHsnPage(1);
                }}
                className="h-9 flex-1 sm:flex-none min-w-[130px] px-2.5 text-[13px] text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                aria-label="GSTR-1 start date"
              />
              <span className="text-xs text-slate-400 font-medium">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setHsnPage(1);
                }}
                className="h-9 flex-1 sm:flex-none min-w-[130px] px-2.5 text-[13px] text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                aria-label="GSTR-1 end date"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="primary" size="sm" startIcon={<Download className="h-3.5 w-3.5" />} onClick={() => handleDownloadGstr1('invoices')}>
                GSTR-1 Invoices CSV
              </Button>
              <Button variant="outline" size="sm" startIcon={<Download className="h-3.5 w-3.5" />} onClick={() => handleDownloadGstr1('hsn')}>
                HSN Summary CSV
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card bodyClassName="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-400">B2B Invoices (with GSTIN)</span>
              <p className="text-xl font-bold text-slate-900">{gstr1Res?.data?.totals?.b2bCount ?? 0}</p>
            </Card>
            <Card bodyClassName="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-400">B2C Invoices</span>
              <p className="text-xl font-bold text-slate-900">{gstr1Res?.data?.totals?.b2cCount ?? 0}</p>
            </Card>
            <Card bodyClassName="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-400">Taxable Value</span>
              <p className="text-xl font-bold text-slate-900">₹ {formatCurrency(gstr1Res?.data?.totals?.taxableValue)}</p>
            </Card>
            <Card bodyClassName="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-400">Total Output GST</span>
              <p className="text-xl font-bold text-indigo-700">₹ {formatCurrency(gstr1Res?.data?.totals?.totalTax)}</p>
            </Card>
          </div>

          <Card title="HSN / SAC Summary" subtitle="Ready for CA / GST portal filing" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-6">HSN/SAC</th>
                    <th className="py-3 px-3 text-right">GST %</th>
                    <th className="py-3 px-3 text-right">Qty</th>
                    <th className="py-3 px-3 text-right">Taxable</th>
                    <th className="py-3 px-3 text-right">CGST</th>
                    <th className="py-3 px-3 text-right">SGST</th>
                    <th className="py-3 px-3 text-right">IGST</th>
                    <th className="py-3 px-6 text-right">Total Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isGstr1Loading && (
                    <tr><td colSpan="8" className="py-8 text-center text-slate-400">Loading GSTR-1 HSN summary...</td></tr>
                  )}
                  {!isGstr1Loading && pagedHsnEntries.map((h, i) => (
                    <tr key={`${h.hsnCode}-${h.gstRate}-${i}`} className="hover:bg-slate-50">
                      <td className="py-3 px-6 font-bold text-slate-900">{h.hsnCode}</td>
                      <td className="py-3 px-3 text-right text-slate-600">{h.gstRate}%</td>
                      <td className="py-3 px-3 text-right text-slate-700">{h.qty}</td>
                      <td className="py-3 px-3 text-right text-slate-700">₹ {formatCurrency(h.taxableValue)}</td>
                      <td className="py-3 px-3 text-right text-slate-600">₹ {formatCurrency(h.cgst)}</td>
                      <td className="py-3 px-3 text-right text-slate-600">₹ {formatCurrency(h.sgst)}</td>
                      <td className="py-3 px-3 text-right text-slate-600">₹ {formatCurrency(h.igst)}</td>
                      <td className="py-3 px-6 text-right font-bold text-slate-900">₹ {formatCurrency(h.totalValue)}</td>
                    </tr>
                  ))}
                  {!isGstr1Loading && hsnEntries.length === 0 && (
                    <TableEmptyRow
                    colSpan={8}
                    title="No completed sales in this period"
                    description="Adjust the date range to view the HSN / SAC summary."
                    compact
                  />
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={safeHsnPage}
              totalPages={hsnTotalPages}
              onPageChange={(p) => setHsnPage(p)}
              limit={REPORT_PAGE_SIZE}
              total={hsnEntries.length}
              className="rounded-none rounded-b-2xl border-0 border-t border-slate-100 shadow-none"
            />
          </Card>

          <Card title="1-Click Data Backups (CSV / Excel)" subtitle="Download clean spreadsheets for accounting or offline backup">
            <div className="flex flex-wrap gap-3">
              {['products', 'customers', 'sales', 'expenses'].map((entity) => (
                <Button
                  key={entity}
                  variant="outline"
                  size="sm"
                  startIcon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => handleExportEntity(entity)}
                  className="capitalize"
                >
                  Export {entity} CSV
                </Button>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default BusinessReports;
