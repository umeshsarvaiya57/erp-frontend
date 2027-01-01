import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCircle2, MessageSquare, Clock, IndianRupee } from 'lucide-react';
import { crmApi } from '../../api/crmApi';
import { whatsappApi } from '../../api/whatsappApi';
import { formatCurrency } from '../../utils/formatters';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { toast } from '../ui/toast/toastService';

export const DashboardAlertsCard = () => {
  const queryClient = useQueryClient();
  const [remindingId, setRemindingId] = useState(null);

  const { data: res, isLoading } = useQuery({
    queryKey: ['crm-alerts'],
    queryFn: () => crmApi.getAlerts(),
    staleTime: 2 * 60 * 1000,
  });

  const completeFollowUp = useMutation({
    mutationFn: (id) => crmApi.updateFollowUpStatus(id, 'COMPLETED'),
    onSuccess: () => {
      toast.success('Follow-up marked completed.');
      queryClient.invalidateQueries({ queryKey: ['crm-alerts'] });
    },
    onError: (err) => toast.error(err.message || 'Failed to update follow-up.'),
  });

  const remindMutation = useMutation({
    mutationFn: (customerId) => whatsappApi.sendPaymentReminder(customerId),
    onSuccess: (r) => {
      toast.success(r.message || 'Payment reminder sent on WhatsApp!');
      setRemindingId(null);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to send WhatsApp reminder.');
      setRemindingId(null);
    },
  });

  const alerts = res?.data;
  const followUps = alerts?.overdueFollowUps || [];
  const dueCustomers = alerts?.dueCustomers || [];
  const counts = alerts?.counts || { overdueFollowUpsCount: 0, dueCustomersCount: 0, totalReceivable: 0 };

  if (isLoading || (followUps.length === 0 && dueCustomers.length === 0)) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Today's & Overdue CRM Follow-Ups */}
      <Card
        title={
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-600" />
            <span>Today&apos;s &amp; Overdue Follow-Ups</span>
            <Badge variant={followUps.length > 0 ? 'warning' : 'success'}>{counts.overdueFollowUpsCount}</Badge>
          </div>
        }
        subtitle="Leads & customers awaiting callback"
        bodyClassName="p-0"
      >
        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
          {followUps.map((f) => {
            const target = f.leadId || f.customerId;
            const kind = f.leadId ? 'Lead' : 'Customer';
            const isPast = new Date(f.scheduledDate).getTime() < Date.now();
            return (
              <div key={f._id} className="px-6 py-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 truncate">{target?.name || 'Contact'}</span>
                    <Badge variant="neutral">{kind}</Badge>
                    {isPast && <Badge variant="danger">Overdue</Badge>}
                  </div>
                  <p className="text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <Clock className="h-3 w-3" />
                    {new Date(f.scheduledDate).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    • {f.type}
                    {f.notes ? ` — ${f.notes}` : ''}
                  </p>
                </div>
                <Button
                  variant="text"
                  size="sm"
                  startIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() => completeFollowUp.mutate(f._id)}
                  className="text-emerald-700 hover:bg-emerald-50 shrink-0"
                >
                  Done
                </Button>
              </div>
            );
          })}
          {followUps.length === 0 && (
            <p className="px-6 py-8 text-center text-xs text-slate-400">All caught up! No pending follow-ups.</p>
          )}
        </div>
      </Card>

      {/* Top Pending Dues with 1-Click WhatsApp Reminder */}
      <Card
        title={
          <div className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-rose-600" />
            <span>Pending Customer Dues</span>
            <Badge variant={counts.dueCustomersCount > 0 ? 'danger' : 'success'}>
              ₹ {formatCurrency(counts.totalReceivable)}
            </Badge>
          </div>
        }
        subtitle={`${counts.dueCustomersCount} customer(s) with balance due`}
        bodyClassName="p-0"
      >
        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
          {dueCustomers.map((c) => (
            <div key={c._id} className="px-6 py-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 truncate">{c.name}</p>
                <p className="text-slate-500 font-mono text-[11px]">{c.mobile}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-rose-600">₹ {formatCurrency(c.balance)}</span>
                <Button
                  variant="outline"
                  size="sm"
                  loading={remindingId === c._id && remindMutation.isPending}
                  startIcon={<MessageSquare className="h-3.5 w-3.5 text-emerald-600" />}
                  onClick={() => {
                    setRemindingId(c._id);
                    remindMutation.mutate(c._id);
                  }}
                  className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                >
                  Remind
                </Button>
              </div>
            </div>
          ))}
          {dueCustomers.length === 0 && (
            <p className="px-6 py-8 text-center text-xs text-slate-400">No pending customer dues!</p>
          )}
        </div>
      </Card>
    </div>
  );
};

export default DashboardAlertsCard;
