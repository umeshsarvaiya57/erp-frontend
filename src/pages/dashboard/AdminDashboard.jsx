import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { 
  Building, 
  Users, 
  Plus, 
  Power, 
  Activity,
  LogOut,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { businessApi } from '../../api/businessApi';
import { resolveAssetUrl } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Table, TableEmptyRow } from '../../components/ui/Table';
import { ActionIconButton } from '../../components/ui/ActionIconButton';
import { Modal } from '../../components/ui/Modal';
import { TextField } from '../../components/ui/TextField';
import { Select } from '../../components/ui/Select';
import { SearchInput } from '../../components/ui/SearchInput';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { useAuth } from '../../hooks/useAuth';
import { toast } from '../../components/ui/toast/toastService';

const createBusinessSchema = Yup.object().shape({
  name: Yup.string().required('Business name is required'),
  ownerName: Yup.string().required('Owner name is required'),
  ownerEmail: Yup.string().email('Invalid email').required('Owner email is required'),
  initialPassword: Yup.string().min(6, 'Password must be at least 6 characters').required('Initial password is required'),
  mobile: Yup.string().matches(/^[0-9]{10}$/, 'Mobile must be a 10-digit number').required('Mobile is required'),
  businessType: Yup.string().required('Business type is required'),
});

export const AdminDashboard = () => {
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [bizPage, setBizPage] = useState(1);
  const [logPage, setLogPage] = useState(1);

  // 1. Fetch Global Summary (metrics)
  const dashboardQuery = useQuery({
    queryKey: ['admin-dashboard-summary'],
    queryFn: () => businessApi.getAdminDashboard(),
    select: (res) => res.data,
  });

  // 2. Fetch Business list (paginated, search)
  const businessesQuery = useQuery({
    queryKey: ['admin-businesses', search, bizPage],
    queryFn: () => businessApi.getAllBusinesses({ search, page: bizPage, limit: 10 }),
  });

  // 3. Fetch System Audit Logs (paginated)
  const auditLogsQuery = useQuery({
    queryKey: ['admin-audit-logs', logPage],
    queryFn: () => businessApi.getAdminAuditLogs({ page: logPage, limit: 10 }),
  });

  // Mutation to create business tenant
  const createMutation = useMutation({
    mutationFn: businessApi.createBusiness,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['admin-businesses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      setIsModalOpen(false);
      toast.success('Business tenant and owner created successfully!');
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create business.');
    }
  });

  // Mutation to toggle business status
  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }) => businessApi.updateBusinessStatus(id, isActive),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['admin-businesses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      const statusText = res.data.isActive ? 'activated' : 'deactivated';
      toast.success(`Business tenant ${statusText} successfully.`);
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to update business status.');
    }
  });

  const handleCreateBusiness = (values, { resetForm }) => {
    createMutation.mutate(values, {
      onSuccess: () => resetForm(),
    });
  };

  const handleToggleStatus = (id, currentStatus) => {
    statusMutation.mutate({ id, isActive: !currentStatus });
  };

  const metrics = dashboardQuery.data || { totalBusinesses: 0, activeBusinesses: 0, totalUsers: 0, recentLogs: [] };
  const businesses = businessesQuery.data?.data || [];
  const businessesPagination = businessesQuery.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 };
  const auditLogs = auditLogsQuery.data?.data || [];
  const auditLogsPagination = auditLogsQuery.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Admin Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-6 py-4 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500 rounded-xl text-white">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-none">Super Admin Space</h1>
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">System Administration</span>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          startIcon={<LogOut className="h-4 w-4" />}
          onClick={logout}
        >
          Sign Out
        </Button>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Metric Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="flex items-center gap-5 p-6 hover:shadow-md transition-shadow">
            <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl">
              <Building className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Tenants</span>
              <h2 className="text-3xl font-extrabold text-slate-950 mt-1">
                {dashboardQuery.isLoading ? '...' : metrics.totalBusinesses}
              </h2>
            </div>
          </Card>

          <Card className="flex items-center gap-5 p-6 hover:shadow-md transition-shadow">
            <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl">
              <Building className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Tenants</span>
              <h2 className="text-3xl font-extrabold text-slate-950 mt-1">
                {dashboardQuery.isLoading ? '...' : metrics.activeBusinesses}
              </h2>
            </div>
          </Card>

          <Card className="flex items-center gap-5 p-6 hover:shadow-md transition-shadow">
            <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total System Users</span>
              <h2 className="text-3xl font-extrabold text-slate-950 mt-1">
                {dashboardQuery.isLoading ? '...' : metrics.totalUsers}
              </h2>
            </div>
          </Card>
        </div>

        {/* Business listings table */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap select-none">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Registered Businesses</h2>
              <p className="text-xs text-slate-500 font-medium">Create and manage multi-tenant shop environments</p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
              <SearchInput
                placeholder="Search business..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setBizPage(1);
                }}
                className="w-full sm:w-64"
              />
              <Button
                variant="primary"
                startIcon={<Plus className="h-4 w-4" />}
                onClick={() => setIsModalOpen(true)}
                className="shrink-0"
              >
                Create Business Tenant
              </Button>
            </div>
          </div>

          <Table
            headers={['Logo', 'Business Name', 'Owner Email', 'Mobile', 'Status', 'Actions']}
            loading={businessesQuery.isLoading}
          >
            {businesses.map((biz) => (
              <tr key={biz._id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <Avatar
                    src={resolveAssetUrl(biz.logo)}
                    name={biz.name}
                    size="sm"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-950">
                  {biz.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap font-medium">
                  {biz.email}
                </td>
                <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-500">
                  {biz.mobile || 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Badge variant={biz.isActive ? 'success' : 'danger'}>
                    {biz.isActive ? 'Active' : 'Suspended'}
                  </Badge>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <ActionIconButton
                    variant={biz.isActive ? 'powerOff' : 'powerOn'}
                    label={biz.isActive ? 'Suspend Business' : 'Reactivate Business'}
                    loading={statusMutation.isPending && statusMutation.variables?.id === biz._id}
                    onClick={() => handleToggleStatus(biz._id, biz.isActive)}
                  />
                </td>
              </tr>
            ))}
            {businesses.length === 0 && !businessesQuery.isLoading && (
              <TableEmptyRow
                colSpan={6}
                title="No businesses found"
                description="Try a different search term or create a new business tenant."
              />
            )}
          </Table>
          <Pagination
            page={bizPage}
            totalPages={businessesPagination.totalPages || 1}
            onPageChange={(p) => setBizPage(p)}
            limit={10}
            total={businessesPagination.total || 0}
          />
        </div>

        {/* System Activity audit log */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 select-none">
            <Activity className="h-5 w-5 text-slate-400" />
            <h2 className="text-lg font-bold text-slate-900">System Activity Audit Trail</h2>
          </div>
          <Table
            headers={['Actor', 'Module', 'Action', 'Entity ID', 'Recorded At']}
            loading={auditLogsQuery.isLoading}
          >
            {auditLogs.map((log) => (
              <tr key={log._id} className="hover:bg-slate-50/50">
                <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-950">
                  {log.userId?.name || 'Unknown'}
                  <span className="block text-xs font-normal text-slate-400">{log.userId?.email || ''}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs font-bold uppercase tracking-wider text-slate-500">
                  {log.module}
                </td>
                <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-800">
                  <Badge variant={(log.action || '').includes('DELETE') || (log.action || '').includes('DEACTIVATE') ? 'danger' : 'info'}>
                    {log.action || 'UNKNOWN'}
                  </Badge>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs font-mono text-slate-400">
                  {log.entityId || 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-medium">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {auditLogs.length === 0 && !auditLogsQuery.isLoading && (
              <TableEmptyRow
                colSpan={5}
                title="No audit logs recorded yet"
                description="System actions will appear here as activity occurs."
                compact
              />
            )}
          </Table>
          <Pagination
            page={logPage}
            totalPages={auditLogsPagination.totalPages || 1}
            onPageChange={(p) => setLogPage(p)}
            limit={10}
            total={auditLogsPagination.total || 0}
          />
        </div>
      </main>

      {/* Creation Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register New Business Tenant"
        size="lg"
      >
        <Formik
          initialValues={{
            name: '',
            ownerName: '',
            ownerEmail: '',
            initialPassword: '',
            mobile: '',
            businessType: '',
          }}
          validationSchema={createBusinessSchema}
          onSubmit={handleCreateBusiness}
        >
          {({ values, errors, touched, handleChange, handleBlur }) => (
            <Form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextField
                  label="Business Name"
                  name="name"
                  value={values.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="e.g. Shree Mobile Shop"
                  error={touched.name && errors.name}
                  required
                />

                <Select
                  label="Business Category"
                  name="businessType"
                  value={values.businessType}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  options={[
                    { value: 'retail', label: 'Retail Shop' },
                    { value: 'wholesale', label: 'Wholesale' },
                    { value: 'manufacturing', label: 'Manufacturing' },
                    { value: 'services', label: 'Service Provider' },
                    { value: 'electronics', label: 'Electronics & Mobiles' },
                    { value: 'furniture', label: 'Furniture' },
                    { value: 'other', label: 'Other' },
                  ]}
                  error={touched.businessType && errors.businessType}
                  required
                />

                <TextField
                  label="Business Owner Name"
                  name="ownerName"
                  value={values.ownerName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Owner full name"
                  error={touched.ownerName && errors.ownerName}
                  required
                />

                <TextField
                  label="Owner Mobile"
                  name="mobile"
                  value={values.mobile}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="10-digit mobile number"
                  error={touched.mobile && errors.mobile}
                  required
                />

                <TextField
                  label="Owner Email Address"
                  name="ownerEmail"
                  type="email"
                  value={values.ownerEmail}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="owner@business.com"
                  error={touched.ownerEmail && errors.ownerEmail}
                  required
                />

                <TextField
                  label="Initial Passcode"
                  name="initialPassword"
                  type="password"
                  value={values.initialPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="••••••••"
                  error={touched.initialPassword && errors.initialPassword}
                  required
                />
              </div>

              <div className="flex items-center gap-2 p-3.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-semibold">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>Notice: After tenant creation, the owner must complete their onboarding profile details upon first log in.</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 shrink-0">
                <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={createMutation.isPending}>
                  Create Business Tenant
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Modal>
    </div>
  );
};

export default AdminDashboard;
