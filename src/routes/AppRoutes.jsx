import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { Loader } from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';

// Lazy-loaded pages for optimal initial bundle splitting
const Login = lazy(() => import('../pages/auth/Login').then((m) => ({ default: m.Login || m.default })));
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword').then((m) => ({ default: m.ForgotPassword || m.default })));
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword').then((m) => ({ default: m.ResetPassword || m.default })));
const BusinessSetup = lazy(() => import('../pages/onboarding/BusinessSetup').then((m) => ({ default: m.BusinessSetup || m.default })));
const Dashboard = lazy(() => import('../pages/dashboard/Dashboard').then((m) => ({ default: m.Dashboard || m.default })));
const AdminDashboard = lazy(() => import('../pages/dashboard/AdminDashboard').then((m) => ({ default: m.AdminDashboard || m.default })));
const ProductList = lazy(() => import('../pages/products/ProductList').then((m) => ({ default: m.ProductList || m.default })));
const ProductForm = lazy(() => import('../pages/products/ProductForm').then((m) => ({ default: m.ProductForm || m.default })));
const CategoriesBrands = lazy(() => import('../pages/products/CategoriesBrands').then((m) => ({ default: m.CategoriesBrands || m.default })));
const InventoryHistory = lazy(() => import('../pages/inventory/InventoryHistory').then((m) => ({ default: m.InventoryHistory || m.default })));
const CustomersSuppliers = lazy(() => import('../pages/customers/CustomersSuppliers').then((m) => ({ default: m.CustomersSuppliers || m.default })));
const SalesList = lazy(() => import('../pages/sales/SalesList').then((m) => ({ default: m.SalesList || m.default })));
const QuotationsManager = lazy(() => import('../pages/sales/QuotationsManager').then((m) => ({ default: m.QuotationsManager || m.default })));
const SalesForm = lazy(() => import('../pages/sales/SalesForm').then((m) => ({ default: m.SalesForm || m.default })));
const InvoicePrint = lazy(() => import('../pages/sales/InvoicePrint').then((m) => ({ default: m.InvoicePrint || m.default })));
const PublicInvoiceView = lazy(() => import('../pages/public/PublicInvoiceView').then((m) => ({ default: m.PublicInvoiceView || m.default })));
const PurchasesList = lazy(() => import('../pages/purchases/PurchasesList').then((m) => ({ default: m.PurchasesList || m.default })));
const PurchasesForm = lazy(() => import('../pages/purchases/PurchasesForm').then((m) => ({ default: m.PurchasesForm || m.default })));
const LeadsManager = lazy(() => import('../pages/crm/LeadsManager').then((m) => ({ default: m.LeadsManager || m.default })));
const TimelineActivities = lazy(() => import('../pages/crm/TimelineActivities').then((m) => ({ default: m.TimelineActivities || m.default })));
const EmployeesManager = lazy(() => import('../pages/employees/EmployeesManager').then((m) => ({ default: m.EmployeesManager || m.default })));
const BusinessReports = lazy(() => import('../pages/reports/BusinessReports').then((m) => ({ default: m.BusinessReports || m.default })));
const ExpensesManager = lazy(() => import('../pages/expenses/ExpensesManager').then((m) => ({ default: m.ExpensesManager || m.default })));
const BusinessProfile = lazy(() => import('../pages/settings/BusinessProfile').then((m) => ({ default: m.BusinessProfile || m.default })));
const WhatsAppGatewaySettings = lazy(() => import('../pages/settings/WhatsAppGatewaySettings').then((m) => ({ default: m.WhatsAppGatewaySettings || m.default })));
const WhatsAppBroadcast = lazy(() => import('../pages/settings/WhatsAppBroadcast').then((m) => ({ default: m.WhatsAppBroadcast || m.default })));
const BillFormatSettings = lazy(() => import('../pages/settings/BillFormatSettings').then((m) => ({ default: m.BillFormatSettings || m.default })));

const withPageSuspense = (element) => (
  <Suspense fallback={<Loader fullscreen />}>
    {element}
  </Suspense>
);

const RoleAwareRedirect = () => {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <Loader fullscreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user?.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/dashboard'} replace />;
};

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Customer Routes (No Login Required) */}
      <Route path="/public/invoices/:id" element={withPageSuspense(<PublicInvoiceView />)} />
      <Route path="/invoices/public/:id" element={withPageSuspense(<PublicInvoiceView />)} />

      {/* Public Guest Auth Routes */}
      <Route path="/login" element={withPageSuspense(<PublicRoute><Login /></PublicRoute>)} />
      <Route path="/forgot-password" element={withPageSuspense(<PublicRoute><ForgotPassword /></PublicRoute>)} />
      <Route path="/reset-password" element={withPageSuspense(<PublicRoute><ResetPassword /></PublicRoute>)} />

      {/* Tenant Onboarding Setup */}
      <Route
        path="/business/setup"
        element={withPageSuspense(
          <ProtectedRoute blockSuperAdmin allowedRoles={['OWNER']}>
            <BusinessSetup />
          </ProtectedRoute>
        )}
      />

      {/* Protected Business Workspace Routes (Suspense lives inside AppLayout so Sidebar never blinks) */}
      <Route
        element={
          <ProtectedRoute blockSuperAdmin>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />

        {/* ERP: Products & Inventory */}
        <Route path="/products" element={<ProtectedRoute inline requiredPermission="products.view"><ProductList /></ProtectedRoute>} />
        <Route path="/products/new" element={<ProtectedRoute inline requiredPermission="products.create"><ProductForm /></ProtectedRoute>} />
        <Route path="/products/:id/edit" element={<ProtectedRoute inline requiredPermission="products.update"><ProductForm /></ProtectedRoute>} />
        <Route path="/categories" element={<ProtectedRoute inline requiredPermission="products.view"><CategoriesBrands /></ProtectedRoute>} />
        <Route path="/inventory" element={<ProtectedRoute inline requiredPermission="inventory.view"><InventoryHistory /></ProtectedRoute>} />

        {/* CRM */}
        <Route path="/customers" element={<ProtectedRoute inline requiredPermission="customers.view"><CustomersSuppliers /></ProtectedRoute>} />
        <Route path="/leads" element={<ProtectedRoute inline requiredPermission="crm.view"><LeadsManager /></ProtectedRoute>} />
        <Route path="/activities" element={<ProtectedRoute inline requiredPermission="crm.view"><TimelineActivities /></ProtectedRoute>} />

        {/* Sales */}
        <Route path="/sales" element={<ProtectedRoute inline requiredPermission="sales.view"><SalesList /></ProtectedRoute>} />
        <Route path="/quotations" element={<ProtectedRoute inline requiredPermission="sales.view"><QuotationsManager /></ProtectedRoute>} />
        <Route path="/sales/new" element={<ProtectedRoute inline requiredPermission="sales.create"><SalesForm /></ProtectedRoute>} />
        <Route path="/invoices/:id" element={<ProtectedRoute inline requiredPermission="sales.view"><InvoicePrint /></ProtectedRoute>} />

        {/* Purchases */}
        <Route path="/purchases" element={<ProtectedRoute inline requiredPermission="purchases.view"><PurchasesList /></ProtectedRoute>} />
        <Route path="/purchases/new" element={<ProtectedRoute inline requiredPermission="purchases.create"><PurchasesForm /></ProtectedRoute>} />

        {/* Finance & Reports */}
        <Route path="/gst" element={<ProtectedRoute inline requiredPermission="reports.view"><BusinessReports /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute inline requiredPermission="reports.view"><BusinessReports /></ProtectedRoute>} />
        <Route path="/expenses" element={<ProtectedRoute inline requiredPermission="reports.view"><ExpensesManager /></ProtectedRoute>} />

        {/* Management & Settings */}
        <Route path="/employees" element={<ProtectedRoute inline requiredPermission="employees.view"><EmployeesManager /></ProtectedRoute>} />
        <Route path="/settings/business" element={<ProtectedRoute inline allowedRoles={['OWNER']} requiredPermission="settings.update"><BusinessProfile /></ProtectedRoute>} />
        <Route path="/settings/whatsapp" element={<ProtectedRoute inline allowedRoles={['OWNER']} requiredPermission="settings.update"><WhatsAppGatewaySettings /></ProtectedRoute>} />
        <Route path="/settings/whatsapp-broadcast" element={<ProtectedRoute inline allowedRoles={['OWNER']} requiredPermission="settings.update"><WhatsAppBroadcast /></ProtectedRoute>} />
        <Route path="/settings/bill-format" element={<ProtectedRoute inline allowedRoles={['OWNER']} requiredPermission="settings.update"><BillFormatSettings /></ProtectedRoute>} />
      </Route>

      {/* Super Admin Management Workspace */}
      <Route
        path="/admin/dashboard"
        element={withPageSuspense(
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <AdminDashboard />
          </ProtectedRoute>
        )}
      />

      {/* Role-aware Fallback Redirect */}
      <Route path="*" element={<RoleAwareRedirect />} />
    </Routes>
  );
};

export default AppRoutes;
