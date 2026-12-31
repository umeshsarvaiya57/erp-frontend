import React, { useState } from 'react';
import { BarChart3, IndianRupee, Percent } from 'lucide-react';
import { useReports } from '../../hooks/useReports';
import { formatCurrency } from '../../utils/formatters';
import { Card } from '../../components/ui/Card';
import { PageContentSkeleton } from '../../components/ui/Skeleton';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export const BusinessReports = () => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { financialReport, isLoading } = useReports({
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  });

  if (isLoading) {
    return <PageContentSkeleton />;
  }

  const salesSummary = financialReport?.salesSummary || {};
  const purchasesSummary = financialReport?.purchasesSummary || {};
  const gstPayableSummary = financialReport?.gstPayableSummary || {};
  const profitSummary = financialReport?.profitSummary || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap select-none">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-slate-500" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 leading-none">Financial &amp; GST Reports</h1>
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider block mt-1">
              {profitSummary?.basis === 'COGS' ? 'COGS-based Gross Profit & GST Summary' : 'Ex-Tax Cash Flow & GST Summary'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            aria-label="Start date"
          />
          <span className="text-xs text-slate-400 font-bold">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
            aria-label="End date"
          />
          {(startDate || endDate) && (
            <Button variant="outline" size="sm" onClick={() => { setStartDate(''); setEndDate(''); }}>
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card title="Workspace Profitability" subtitle={profitSummary?.basis === 'COGS' ? 'Revenue ex-GST minus item COGS' : 'Sales ex-GST minus purchases ex-GST'} className="md:col-span-1">
          <div className="space-y-6 py-2 select-none">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <IndianRupee className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  {profitSummary?.basis === 'COGS' ? 'Gross Profit' : 'Net Operating Flow'}
                </span>
                <span className="text-xl font-bold text-slate-950">₹ {formatCurrency(profitSummary?.grossProfit)}</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <Percent className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Margin</span>
                <span className="text-xl font-bold text-slate-950">{profitSummary?.margin ?? 0} %</span>
              </div>
            </div>
          </div>
        </Card>

        <Card title="GST Return Summary" subtitle="Net liability logs (completed orders only)" className="md:col-span-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 select-none">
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
    </div>
  );
};

export default BusinessReports;
