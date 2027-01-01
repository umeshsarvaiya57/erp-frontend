import React, { useState } from 'react';
import { Formik, Form } from 'formik';
import { Users2, Plus, Phone, Mail, Edit, Trash2, History, MessageSquare } from 'lucide-react';
import { whatsappApi } from '../../api/whatsappApi';
import { toast } from '../../components/ui/toast/toastService';
import { useCustomers } from '../../hooks/useCustomers';
import { useSuppliers } from '../../hooks/useSuppliers';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import { hasPermission } from '../../utils/permissions';
import { customerSchema } from '../../validations/customerValidation';
import { supplierSchema } from '../../validations/supplierValidation';
import { CustomerLedgerDrawer } from '../../components/customers/CustomerLedgerDrawer';
import { SupplierLedgerDrawer } from '../../components/suppliers/SupplierLedgerDrawer';
import { FilterBar } from '../../components/ui/FilterBar';
import { Button } from '../../components/ui/Button';
import { Table } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { TextField } from '../../components/ui/TextField';
import { TextArea } from '../../components/ui/TextArea';
import { Pagination } from '../../components/ui/Pagination';
import { Badge } from '../../components/ui/Badge';
import { SearchInput } from '../../components/ui/SearchInput';
import { ActionIconButton } from '../../components/ui/ActionIconButton';
import { formatCurrency } from '../../utils/formatters';

export const CustomersSuppliers = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('customers');
  const [custPage, setCustPage] = useState(1);
  const [suppPage, setSuppPage] = useState(1);
  const [custSearch, setCustSearch] = useState('');
  const [suppSearch, setSuppSearch] = useState('');
  const debouncedCustSearch = useDebounce(custSearch, 300);
  const debouncedSuppSearch = useDebounce(suppSearch, 300);

  // Modals & Drawer state
  const [isCustModalOpen, setIsCustModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [ledgerCustomerId, setLedgerCustomerId] = useState(null);
  const [ledgerSupplierId, setLedgerSupplierId] = useState(null);
  const [remindingCustomerId, setRemindingCustomerId] = useState(null);
  const [isSuppModalOpen, setIsSuppModalOpen] = useState(false);

  const canCreateCust = hasPermission(user, 'customers.create');
  const canUpdateCust = hasPermission(user, 'customers.update');
  const canDeleteCust = hasPermission(user, 'customers.delete');

  // Fetch only active tab to avoid unnecessary requests on mount
  const {
    customers,
    pagination: custPagination,
    isLoading: isCustLoading,
    createCustomer,
    isCreating: isCustCreating,
    updateCustomer,
    isUpdating: isCustUpdating,
    deleteCustomer,
    isDeleting: isCustDeleting,
  } = useCustomers(
    { page: custPage, limit: 10, search: debouncedCustSearch },
    { enabled: activeTab === 'customers' }
  );

  const {
    suppliers,
    pagination: suppPagination,
    isLoading: isSuppLoading,
    createSupplier,
    isCreating: isSuppCreating,
  } = useSuppliers(
    { page: suppPage, limit: 10, search: debouncedSuppSearch },
    { enabled: activeTab === 'suppliers' }
  );

  const openCreateCustomer = () => {
    setEditingCustomer(null);
    setIsCustModalOpen(true);
  };

  const openEditCustomer = (customer) => {
    setEditingCustomer(customer);
    setIsCustModalOpen(true);
  };

  const handleCustomerSubmit = (values, { resetForm }) => {
    const payload = {
      ...values,
      email: values.email?.trim() || '',
      gstNumber: values.gstNumber?.trim() ? values.gstNumber.trim().toUpperCase() : '',
      panNumber: values.panNumber?.trim() ? values.panNumber.trim().toUpperCase() : '',
    };

    if (editingCustomer) {
      delete payload.openingBalance;
      updateCustomer(
        { id: editingCustomer._id, data: payload },
        {
          onSuccess: () => {
            setIsCustModalOpen(false);
            setEditingCustomer(null);
            resetForm();
          },
        }
      );
    } else {
      createCustomer(payload, {
        onSuccess: () => {
          setIsCustModalOpen(false);
          resetForm();
        },
      });
    }
  };

  const handleToggleCustomerActive = (customer) => {
    updateCustomer({
      id: customer._id,
      data: { isActive: customer.isActive === false },
    });
  };

  const handleToggleWhatsAppOptIn = (customer) => {
    updateCustomer({
      id: customer._id,
      data: { whatsappOptIn: customer.whatsappOptIn === false },
    });
  };

  const handleSendDueReminder = async (customer) => {
    setRemindingCustomerId(customer._id);
    try {
      const res = await whatsappApi.sendPaymentReminder(customer._id);
      toast.success(res.message || `Reminder sent to ${customer.name}`);
    } catch (err) {
      toast.error(err.message || 'Failed to send WhatsApp reminder.');
    } finally {
      setRemindingCustomerId(null);
    }
  };

  const handleDeleteCustomer = (customer) => {
    if (confirm(`Delete customer "${customer.name}"? This is only allowed when balance is ₹0 and no invoices exist.`)) {
      deleteCustomer(customer._id);
    }
  };

  const handleCreateSupplierSubmit = (values, { resetForm }) => {
    const payload = {
      ...values,
      gstNumber: values.gstNumber?.trim() ? values.gstNumber.trim().toUpperCase() : '',
      panNumber: values.panNumber?.trim() ? values.panNumber.trim().toUpperCase() : '',
    };
    createSupplier(payload, {
      onSuccess: () => {
        setIsSuppModalOpen(false);
        resetForm();
      },
    });
  };

  const customerInitialValues = {
    name: editingCustomer?.name ?? '',
    mobile: editingCustomer?.mobile ?? '',
    email: editingCustomer?.email ?? '',
    address: editingCustomer?.address ?? '',
    city: editingCustomer?.city ?? '',
    state: editingCustomer?.state ?? '',
    pincode: editingCustomer?.pincode ?? '',
    gstNumber: editingCustomer?.gstNumber ?? '',
    panNumber: editingCustomer?.panNumber ?? '',
    creditLimit: editingCustomer?.creditLimit ?? 0,
    openingBalance: editingCustomer?.openingBalance ?? 0,
    notes: editingCustomer?.notes ?? '',
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap select-none">
        <div className="flex items-center gap-2">
          <Users2 className="h-6 w-6 text-slate-500" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 leading-none">CRM Contacts</h1>
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider block mt-1">Manage accounts, history, and due balances</span>
          </div>
        </div>
        {(activeTab === 'customers' ? canCreateCust : true) && (
          <Button
            variant="primary"
            startIcon={<Plus className="h-4 w-4" />}
            onClick={() => (activeTab === 'customers' ? openCreateCustomer() : setIsSuppModalOpen(true))}
          >
            {activeTab === 'customers' ? 'Register Customer' : 'Register Supplier'}
          </Button>
        )}
      </div>

      {/* Tabs Switcher */}
      <div className="border-b border-slate-200 select-none overflow-x-auto">
        <nav className="flex gap-5 -mb-px whitespace-nowrap">
          <button
            onClick={() => setActiveTab('customers')}
            className={`pb-2.5 px-1 text-sm font-semibold border-b-2 transition-all duration-150 ${activeTab === 'customers' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}
          >
            Customers ({custPagination?.total || 0})
          </button>
          <button
            onClick={() => setActiveTab('suppliers')}
            className={`pb-2.5 px-1 text-sm font-semibold border-b-2 transition-all duration-150 ${activeTab === 'suppliers' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'}`}
          >
            Suppliers ({suppPagination?.total || 0})
          </button>
        </nav>
      </div>

      {activeTab === 'customers' ? (
        <div className="space-y-3">
          <FilterBar>
            <SearchInput
              value={custSearch}
              onChange={(e) => { setCustSearch(e.target.value); setCustPage(1); }}
              placeholder="Search customers by name, mobile, or email..."
              className="sm:max-w-md"
            />
          </FilterBar>

          <Table
            headers={['Customer Info', 'Location/State', 'Credit Limit', 'Balance Owed', 'Status', 'Actions']}
            loading={isCustLoading}
          >
            {customers.map((c) => {
              const isActive = c.isActive !== false;
              return (
                <tr key={c._id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setLedgerCustomerId(c._id)}
                      className="flex flex-col text-left group"
                    >
                      <span className="font-semibold text-slate-900 group-hover:text-primary-600 text-sm leading-snug">
                        {c.name}
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-0.5"><Phone className="h-3 w-3" /> {c.mobile}</span>
                        {c.email && <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-0.5"><Mail className="h-3 w-3" /> {c.email}</span>}
                      </div>
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-600 text-sm">
                    {c.city ? `${c.city}${c.state ? `, ${c.state}` : ''}` : c.state || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-700">
                    ₹ {formatCurrency(c.creditLimit)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={Number(c.balance || 0) > 0 ? 'danger' : 'neutral'}>
                      ₹ {formatCurrency(c.balance)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        disabled={!canUpdateCust}
                        onClick={() => handleToggleCustomerActive(c)}
                        className={`text-xs font-semibold px-2 py-0.5 rounded-lg border transition-colors select-none ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/60'
                            : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100/60'
                        } disabled:cursor-not-allowed disabled:opacity-75`}
                      >
                        {isActive ? 'Active' : 'Inactive'}
                      </button>
                      <button
                        type="button"
                        disabled={!canUpdateCust}
                        onClick={() => handleToggleWhatsAppOptIn(c)}
                        title="Toggle WhatsApp promotional broadcast opt-in"
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border transition-colors select-none ${
                          c.whatsappOptIn !== false
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        } disabled:cursor-not-allowed disabled:opacity-75`}
                      >
                        {c.whatsappOptIn !== false ? 'WA On' : 'WA Off'}
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <ActionIconButton variant="ledger" label="Customer Ledger & History" onClick={() => setLedgerCustomerId(c._id)} />
                      {canUpdateCust && Number(c.balance || 0) > 0 && (
                        <ActionIconButton
                          variant="remind"
                          label="WhatsApp Due Reminder"
                          loading={remindingCustomerId === c._id}
                          onClick={() => handleSendDueReminder(c)}
                        />
                      )}
                      {canUpdateCust && (
                        <ActionIconButton variant="edit" label="Edit Customer" onClick={() => openEditCustomer(c)} />
                      )}
                      {canDeleteCust && (
                        <ActionIconButton
                          variant="delete"
                          label="Delete Customer"
                          disabled={isCustDeleting}
                          onClick={() => handleDeleteCustomer(c)}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {customers.length === 0 && !isCustLoading && (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center text-slate-400 font-medium">
                  No customers found. Click "Register Customer" to add one.
                </td>
              </tr>
            )}
          </Table>

          <Pagination
            page={custPage}
            totalPages={custPagination?.totalPages || 1}
            onPageChange={(p) => setCustPage(p)}
            limit={10}
            total={custPagination?.total || 0}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <FilterBar>
            <SearchInput
              value={suppSearch}
              onChange={(e) => { setSuppSearch(e.target.value); setSuppPage(1); }}
              placeholder="Search suppliers by name, mobile, or email..."
              className="sm:max-w-md"
            />
          </FilterBar>

          <Table
            headers={['Supplier Details', 'GST / PAN Code', 'Balance Owed to Them', 'Joined Date', 'Actions']}
            loading={isSuppLoading}
          >
            {suppliers.map((s) => (
              <tr key={s._id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-900 text-sm leading-snug">{s.name}</span>
                    {s.companyName && <span className="text-xs text-slate-500 font-medium">{s.companyName}</span>}
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-slate-500 font-semibold flex items-center gap-0.5"><Phone className="h-3 w-3" /> {s.mobile}</span>
                      {s.email && <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-0.5"><Mail className="h-3 w-3" /> {s.email}</span>}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-500 text-xs">
                  <div className="flex flex-col">
                    {s.gstNumber && <span>GSTIN: {s.gstNumber}</span>}
                    {s.panNumber && <span>PAN: {s.panNumber}</span>}
                    {!s.gstNumber && !s.panNumber && '-'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Badge variant={Number(s.balance || 0) > 0 ? 'warning' : 'neutral'}>
                    ₹ {formatCurrency(s.balance)}
                  </Badge>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-medium">
                  {new Date(s.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <ActionIconButton variant="ledger" label="Supplier Ledger & Payments" onClick={() => setLedgerSupplierId(s._id)} />
                </td>
              </tr>
            ))}
            {suppliers.length === 0 && !isSuppLoading && (
              <tr>
                <td colSpan="5" className="px-6 py-12 text-center text-slate-400 font-medium">
                  No suppliers found. Click "Register Supplier" to add one.
                </td>
              </tr>
            )}
          </Table>

          <Pagination
            page={suppPage}
            totalPages={suppPagination?.totalPages || 1}
            onPageChange={(p) => setSuppPage(p)}
            limit={10}
            total={suppPagination?.total || 0}
          />
        </div>
      )}

      {/* Customer Create / Edit Modal */}
      <Modal
        isOpen={isCustModalOpen}
        onClose={() => {
          setIsCustModalOpen(false);
          setEditingCustomer(null);
        }}
        title={editingCustomer ? `Edit Customer — ${editingCustomer.name}` : 'Register Customer'}
        size="lg"
      >
        <Formik
          initialValues={customerInitialValues}
          enableReinitialize
          validationSchema={customerSchema}
          onSubmit={handleCustomerSubmit}
        >
          {({ values, errors, touched, handleChange, handleBlur, setFieldValue }) => (
            <Form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextField
                  label="Customer Name"
                  name="name"
                  value={values.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="e.g. Ramesh Kumar"
                  error={touched.name && errors.name}
                  required
                />
                <TextField
                  label="Mobile Number"
                  name="mobile"
                  value={values.mobile}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="10-digit number"
                  error={touched.mobile && errors.mobile}
                  required
                />
                <TextField
                  label="Email Address"
                  name="email"
                  type="email"
                  value={values.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="name@mail.com"
                  error={touched.email && errors.email}
                />
                <TextField
                  label="Pincode"
                  name="pincode"
                  value={values.pincode}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="6-digit pincode"
                  error={touched.pincode && errors.pincode}
                />
                <TextField
                  label="City"
                  name="city"
                  value={values.city}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="City"
                  error={touched.city && errors.city}
                />
                <TextField
                  label="State"
                  name="state"
                  value={values.state}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="State (e.g. Gujarat)"
                  error={touched.state && errors.state}
                />
                <TextField
                  label="GSTIN Number"
                  name="gstNumber"
                  value={values.gstNumber}
                  onChange={(e) => setFieldValue('gstNumber', e.target.value.toUpperCase())}
                  onBlur={handleBlur}
                  placeholder="15-digit GSTIN"
                  error={touched.gstNumber && errors.gstNumber}
                />
                <TextField
                  label="PAN Number"
                  name="panNumber"
                  value={values.panNumber}
                  onChange={(e) => setFieldValue('panNumber', e.target.value.toUpperCase())}
                  onBlur={handleBlur}
                  placeholder="10-digit PAN"
                  error={touched.panNumber && errors.panNumber}
                />
                <TextField
                  label="Credit Limit (₹)"
                  name="creditLimit"
                  type="number"
                  value={values.creditLimit}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="0.00"
                  error={touched.creditLimit && errors.creditLimit}
                />
                <TextField
                  label="Opening Owed Balance (₹)"
                  name="openingBalance"
                  type="number"
                  value={values.openingBalance}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="0.00"
                  disabled={Boolean(editingCustomer)}
                  error={touched.openingBalance && errors.openingBalance}
                />
                <div className="md:col-span-2">
                  <TextField
                    label="Address"
                    name="address"
                    value={values.address}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Street / area"
                    error={touched.address && errors.address}
                  />
                </div>
                <div className="md:col-span-2">
                  <TextArea
                    label="Notes"
                    name="notes"
                    value={values.notes}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Customer specs, credit history notes..."
                    error={touched.notes && errors.notes}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCustModalOpen(false);
                    setEditingCustomer(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={isCustCreating || isCustUpdating}>
                  {editingCustomer ? 'Save Changes' : 'Register Customer'}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Modal>

      {/* Supplier Registration Modal */}
      <Modal
        isOpen={isSuppModalOpen}
        onClose={() => setIsSuppModalOpen(false)}
        title="Register Supplier"
        size="lg"
      >
        <Formik
          initialValues={{
            name: '', companyName: '', mobile: '', email: '',
            address: '', city: '', state: '', pincode: '',
            gstNumber: '', panNumber: '', openingBalance: 0, notes: ''
          }}
          validationSchema={supplierSchema}
          onSubmit={handleCreateSupplierSubmit}
        >
          {({ values, errors, touched, handleChange, handleBlur, setFieldValue }) => (
            <Form className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextField
                  label="Supplier Name"
                  name="name"
                  value={values.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="e.g. Amit Traders"
                  error={touched.name && errors.name}
                  required
                />
                <TextField
                  label="Company Name"
                  name="companyName"
                  value={values.companyName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Company official name"
                  error={touched.companyName && errors.companyName}
                />
                <TextField
                  label="Mobile Number"
                  name="mobile"
                  value={values.mobile}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="10-digit number"
                  error={touched.mobile && errors.mobile}
                  required
                />
                <TextField
                  label="Email Address"
                  name="email"
                  type="email"
                  value={values.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="supplier@mail.com"
                  error={touched.email && errors.email}
                />
                <TextField
                  label="GSTIN Number"
                  name="gstNumber"
                  value={values.gstNumber}
                  onChange={(e) => setFieldValue('gstNumber', e.target.value.toUpperCase())}
                  onBlur={handleBlur}
                  placeholder="15-digit GSTIN"
                  error={touched.gstNumber && errors.gstNumber}
                />
                <TextField
                  label="PAN Number"
                  name="panNumber"
                  value={values.panNumber}
                  onChange={(e) => setFieldValue('panNumber', e.target.value.toUpperCase())}
                  onBlur={handleBlur}
                  placeholder="10-digit PAN"
                  error={touched.panNumber && errors.panNumber}
                />
                <TextField
                  label="Opening Due Balance (₹)"
                  name="openingBalance"
                  type="number"
                  value={values.openingBalance}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="0.00"
                  error={touched.openingBalance && errors.openingBalance}
                />
                <div className="md:col-span-2">
                  <TextField
                    label="Address"
                    name="address"
                    value={values.address}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Supplier headquarters street"
                    error={touched.address && errors.address}
                  />
                </div>
                <TextField
                  label="City"
                  name="city"
                  value={values.city}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="City"
                  error={touched.city && errors.city}
                />
                <TextField
                  label="State"
                  name="state"
                  value={values.state}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="State (e.g. Gujarat)"
                  error={touched.state && errors.state}
                />
                <TextField
                  label="Pincode"
                  name="pincode"
                  value={values.pincode}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="6-digit pincode"
                  error={touched.pincode && errors.pincode}
                />
                <div className="md:col-span-2">
                  <TextArea
                    label="Notes"
                    name="notes"
                    value={values.notes}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Supplier specifications, pricing contracts..."
                    error={touched.notes && errors.notes}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 shrink-0">
                <Button type="button" variant="outline" onClick={() => setIsSuppModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" loading={isSuppCreating}>Register Supplier</Button>
              </div>
            </Form>
          )}
        </Formik>
      </Modal>

      {/* Customer Detail / Invoice History / Payment Ledger Drawer */}
      <CustomerLedgerDrawer
        customerId={ledgerCustomerId}
        onClose={() => setLedgerCustomerId(null)}
      />

      {/* Supplier Ledger & Payment Drawer */}
      <SupplierLedgerDrawer
        supplierId={ledgerSupplierId}
        onClose={() => setLedgerSupplierId(null)}
      />
    </div>
  );
};

export default CustomersSuppliers;
