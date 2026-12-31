import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Formik, Form, FieldArray } from 'formik';
import { ShoppingBag, Plus, Trash2, ArrowLeft, AlertTriangle, QrCode, UserPlus, Search, History, CheckCircle2 } from 'lucide-react';
import { saleSchema } from '../../validations/saleValidation';
import { customerSchema } from '../../validations/customerValidation';
import { useSales } from '../../hooks/useSales';
import { useProducts } from '../../hooks/useProducts';
import { useCustomers, useCustomer } from '../../hooks/useCustomers';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import { hasPermission } from '../../utils/permissions';
import { formatCurrency } from '../../utils/formatters';
import { CustomerLedgerDrawer } from '../../components/customers/CustomerLedgerDrawer';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { Select } from '../../components/ui/Select';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/toast/toastService';

export const SalesForm = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedCustomerId = searchParams.get('customerId') || '';
  const { user } = useAuth();
  const [scanInput, setScanInput] = useState('');
  const [customerLookupQuery, setCustomerLookupQuery] = useState('');
  const debouncedLookupQuery = useDebounce(customerLookupQuery.trim(), 250);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [prefillCustomer, setPrefillCustomer] = useState({ name: '', mobile: '' });
  const [addedCustomer, setAddedCustomer] = useState(null);
  const [ledgerCustomerId, setLedgerCustomerId] = useState(null);
  const audioCtxRef = useRef(null);
  const setInvoiceFieldValueRef = useRef(null);
  const lastAutoMatchedMobileRef = useRef('');

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const playBeep = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const audioCtx = audioCtxRef.current;
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1000, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.08);
    } catch (err) {
      console.warn('AudioContext beep failed:', err);
    }
  };

  const handleBarcodeScan = (e, values, setFieldValue) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const code = scanInput.trim().toLowerCase();
      if (!code) return;

      const product = products.find(
        (p) =>
          (p.barcode || '').trim().toLowerCase() === code ||
          (p.sku || '').trim().toLowerCase() === code
      );
      if (product) {
        const existingIndex = values.items.findIndex(item => item.productId === product._id);

        if (existingIndex !== -1) {
          const currentQty = Number(values.items[existingIndex].quantity) || 0;
          setFieldValue(`items.${existingIndex}.quantity`, currentQty + 1);
          toast.success(`Incremented quantity for ${product.name}`);
        } else {
          const firstItem = values.items[0];
          if (values.items.length === 1 && !firstItem.productId) {
            setFieldValue('items.0.productId', product._id);
            setFieldValue('items.0.quantity', 1);
            setFieldValue('items.0.discount', 0);
          } else {
            setFieldValue('items', [
              ...values.items,
              { productId: product._id, quantity: 1, discount: 0 }
            ]);
          }
          toast.success(`Added ${product.name} to invoice`);
        }
        playBeep();
      } else {
        toast.error(`Product with Barcode/SKU "${scanInput.trim()}" not found.`);
      }
      setScanInput('');
    }
  };

  // Queries for selectors (skip unused sales list fetch)
  const { products } = useProducts({ limit: 100 });
  const { customers, createCustomer, isCreating: isCreatingCustomer } = useCustomers({ limit: 100 });
  const { customer: preselectedCustomer } = useCustomer(preselectedCustomerId);
  const shouldRunLookup = debouncedLookupQuery.length >= 2;
  const { customers: lookupResults, isFetching: isSearchingCustomer } = useCustomers(
    { search: debouncedLookupQuery, limit: 10 },
    { enabled: shouldRunLookup }
  );
  const { createSale, isCreating } = useSales({}, { enabled: false });

  const canCreateCustomer = hasPermission(user, 'customers.create');

  const allCustomers = useMemo(() => {
    const map = new Map();
    for (const c of customers) map.set(c._id, c);
    for (const c of lookupResults) map.set(c._id, c);
    if (preselectedCustomer?._id) map.set(preselectedCustomer._id, preselectedCustomer);
    if (addedCustomer?._id) map.set(addedCustomer._id, addedCustomer);
    return [...map.values()];
  }, [customers, lookupResults, preselectedCustomer, addedCustomer]);

  // Auto-select customer if user enters an exact 10-digit mobile number matching an existing record
  useEffect(() => {
    const digitsOnly = debouncedLookupQuery.replace(/\D/g, '');
    if (digitsOnly.length === 10 && lastAutoMatchedMobileRef.current !== digitsOnly) {
      const exactMatch = allCustomers.find((c) => c.mobile === digitsOnly);
      if (exactMatch) {
        lastAutoMatchedMobileRef.current = digitsOnly;
        setInvoiceFieldValueRef.current?.('customerId', exactMatch._id);
        toast.info(`Selected existing customer: ${exactMatch.name}`);
      }
    }
  }, [debouncedLookupQuery, allCustomers]);

  const openQuickAddWithQuery = (rawQuery = '') => {
    const trimmed = rawQuery.trim();
    const digitsOnly = trimmed.replace(/\D/g, '');
    if (digitsOnly.length >= 6 && /^[0-9+\s-]+$/.test(trimmed)) {
      setPrefillCustomer({ name: '', mobile: digitsOnly.slice(-10) });
    } else {
      setPrefillCustomer({ name: trimmed, mobile: '' });
    }
    setIsAddCustomerOpen(true);
  };

  const handleQuickAddCustomer = (values, { resetForm }) => {
    const payload = {
      name: values.name.trim(),
      mobile: values.mobile.trim(),
      email: values.email?.trim() || undefined,
      city: values.city?.trim() || undefined,
      state: values.state?.trim() || undefined,
      address: values.address?.trim() || undefined,
      gstNumber: values.gstNumber?.trim() ? values.gstNumber.trim().toUpperCase() : undefined,
    };

    createCustomer(payload, {
      onSuccess: (res) => {
        const newCustomer = res?.data;
        if (newCustomer?._id) {
          setAddedCustomer(newCustomer);
          setInvoiceFieldValueRef.current?.('customerId', newCustomer._id);
          setCustomerLookupQuery('');
        }
        setIsAddCustomerOpen(false);
        setPrefillCustomer({ name: '', mobile: '' });
        resetForm();
      },
    });
  };

  const handleFormSubmit = (values) => {
    createSale(values, {
      onSuccess: (res) => {
        const saleId = res?.data?._id || res?._id || res?.data?.data?._id;
        if (saleId) {
          navigate(`/invoices/${saleId}`);
        } else {
          navigate('/sales');
        }
      },
    });
  };

  const getProductLookup = (productId) => {
    return products.find(p => p._id === productId);
  };

  const getCustomerLookup = (customerId) => {
    return allCustomers.find(c => c._id === customerId);
  };

  // Recalculates all subtotal, discount, GST taxes dynamically in the frontend layout
  const calculateInvoiceSummary = (values) => {
    let subtotal = 0;
    let discountTotal = 0;
    let gstTotal = 0;

    values.items.forEach(item => {
      const prod = getProductLookup(item.productId);
      if (prod) {
        const rate = prod.sellingPrice;
        const discount = Number(item.discount) || 0;
        const qty = Number(item.quantity) || 0;
        
        const lineSub = (rate - discount) * qty;
        const lineGst = (lineSub * (prod.gstRate || 0)) / 100;

        subtotal += rate * qty;
        discountTotal += discount * qty;
        gstTotal += lineGst;
      }
    });

    const grandTotal = subtotal - discountTotal + gstTotal;
    const dueAmount = grandTotal - (Number(values.paidAmount) || 0);

    // GST splits representation
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const cust = getCustomerLookup(values.customerId);
    const isInterState = cust?.state && user?.business?.state && 
      cust.state.trim().toLowerCase() !== user.business.state.trim().toLowerCase();

    if (isInterState) {
      igst = gstTotal;
    } else {
      cgst = gstTotal / 2;
      sgst = gstTotal / 2;
    }

    return {
      subtotal,
      discountTotal,
      gstTotal,
      cgst,
      sgst,
      igst,
      grandTotal,
      dueAmount,
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 select-none">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/sales')}
          startIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-6 w-6 text-slate-500" />
          <h1 className="text-2xl font-bold text-slate-900 leading-none">New Sales Invoice</h1>
        </div>
      </div>

      <Formik
        initialValues={{
          customerId: preselectedCustomerId,
          items: [{ productId: '', quantity: 1, discount: 0 }],
          paidAmount: 0,
          paymentMethod: 'CASH',
          notes: '',
        }}
        validationSchema={saleSchema}
        onSubmit={handleFormSubmit}
      >
        {({ values, errors, touched, handleChange, handleBlur, setFieldValue }) => {
          setInvoiceFieldValueRef.current = setFieldValue;
          const summary = calculateInvoiceSummary(values);
          const selectedCustomer = getCustomerLookup(values.customerId);

          return (
            <Form className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Form Panel: Client and Item lists */}
              <div className="lg:col-span-2 space-y-6">
                <Card
                  title="Billing Details"
                  subtitle="Search by mobile number to avoid duplicate customers"
                  extra={
                    canCreateCustomer && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        startIcon={<UserPlus className="h-4 w-4 text-primary-600" />}
                        onClick={() => openQuickAddWithQuery(customerLookupQuery)}
                      >
                        Add Customer
                      </Button>
                    )
                  }
                >
                  <div className="space-y-4">
                    {/* Live mobile/name lookup */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 block">
                        Find Existing Customer by Mobile / Name
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={customerLookupQuery}
                          onChange={(e) => {
                            lastAutoMatchedMobileRef.current = '';
                            setCustomerLookupQuery(e.target.value);
                          }}
                          placeholder="Type 10-digit mobile or customer name..."
                          className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 focus:bg-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 rounded-xl outline-none font-medium text-slate-800 placeholder-slate-400 transition-colors"
                        />
                        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      </div>

                      {shouldRunLookup && (
                        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                          {isSearchingCustomer ? (
                            <span className="text-xs text-slate-500 font-medium block">Searching existing customers...</span>
                          ) : lookupResults.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {lookupResults.map((c) => {
                                const isSelected = values.customerId === c._id;
                                return (
                                  <button
                                    key={c._id}
                                    type="button"
                                    onClick={() => {
                                      setFieldValue('customerId', c._id);
                                      toast.info(`Selected: ${c.name}`);
                                    }}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                                      isSelected
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-white text-slate-700 border-slate-200 hover:border-primary-400'
                                    }`}
                                  >
                                    {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                                    <span>{c.name} ({c.mobile})</span>
                                    {Number(c.balance || 0) > 0 && (
                                      <span className={`text-[10px] font-bold ${isSelected ? 'text-emerald-100' : 'text-red-500'}`}>
                                        • Due ₹{formatCurrency(c.balance)}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-xs text-slate-500 font-medium">
                                No existing customer matches &ldquo;{debouncedLookupQuery}&rdquo;.
                              </span>
                              {canCreateCustomer && (
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  startIcon={<UserPlus className="h-3.5 w-3.5" />}
                                  onClick={() => openQuickAddWithQuery(debouncedLookupQuery)}
                                >
                                  Add &ldquo;{debouncedLookupQuery}&rdquo;
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <Select
                      label="Select Customer Account"
                      name="customerId"
                      value={values.customerId}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      options={allCustomers.map(c => ({
                        value: c._id,
                        label: `${c.name} (${c.mobile})${c.isActive === false ? ' [Inactive]' : ''}`
                      }))}
                      error={touched.customerId && errors.customerId}
                      required
                    />

                    {/* Selected customer account status & quick ledger link */}
                    {selectedCustomer && (
                      <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between gap-3 flex-wrap">
                        <div className="text-xs space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900">{selectedCustomer.name}</span>
                            <span className="text-slate-600 font-medium">{selectedCustomer.mobile}</span>
                            {selectedCustomer.isActive === false && (
                              <Badge variant="danger">Inactive</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 flex-wrap text-[11px] font-semibold text-slate-600">
                            <span>
                              Due Balance:{' '}
                              <span className={Number(selectedCustomer.balance || 0) > 0 ? 'text-red-600 font-bold' : 'text-emerald-700 font-bold'}>
                                ₹{formatCurrency(selectedCustomer.balance)}
                              </span>
                            </span>
                            {Number(selectedCustomer.creditLimit || 0) > 0 && (
                              <span>Credit Limit: ₹{formatCurrency(selectedCustomer.creditLimit)}</span>
                            )}
                            {selectedCustomer.state && <span>State: {selectedCustomer.state}</span>}
                            {selectedCustomer.gstNumber && <span>GSTIN: {selectedCustomer.gstNumber}</span>}
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          startIcon={<History className="h-3.5 w-3.5 text-primary-600" />}
                          onClick={() => setLedgerCustomerId(selectedCustomer._id)}
                        >
                          View History
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>

                {/* Items selection FieldArray */}
                <Card title="Invoice Items List" subtitle="Add items and configure discounts">
                  {/* Barcode/QR scan emulator input */}
                  <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 select-none">
                    <label className="text-xs font-bold text-slate-700 block">
                      Barcode / QR Code / SKU Scanner
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={scanInput}
                        onChange={(e) => setScanInput(e.target.value)}
                        onKeyDown={(e) => handleBarcodeScan(e, values, setFieldValue)}
                        placeholder="Scan item barcode/QR code or SKU, then press Enter..."
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 hover:border-slate-300 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 rounded-xl outline-none font-medium text-slate-800 placeholder-slate-400 transition-colors"
                      />
                      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 shrink-0">
                        <QrCode className="h-5 w-5" />
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-semibold block">
                      Tip: Keep cursor inside this field and scan with scanner. It plays a retail beep sound automatically.
                    </span>
                  </div>

                  <FieldArray name="items">
                    {({ push, remove }) => (
                      <div className="space-y-4">
                        {values.items.map((item, index) => {
                          const selectedProd = getProductLookup(item.productId);
                          const lineTotal = selectedProd 
                            ? ((selectedProd.sellingPrice - (Number(item.discount) || 0)) * (Number(item.quantity) || 0)) * (1 + selectedProd.gstRate / 100)
                            : 0;

                          return (
                            <div 
                              key={index} 
                              className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center gap-4"
                            >
                              <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="md:col-span-2">
                                  <Select
                                    label="Item Name"
                                    name={`items.${index}.productId`}
                                    value={item.productId}
                                    onChange={(e) => {
                                      handleChange(e);
                                      // Reset default values
                                      setFieldValue(`items.${index}.quantity`, 1);
                                      setFieldValue(`items.${index}.discount`, 0);
                                    }}
                                    onBlur={handleBlur}
                                    options={products.map(p => ({ value: p._id, label: `${p.name} (SKU: ${p.sku})` }))}
                                    error={touched.items?.[index]?.productId && errors.items?.[index]?.productId}
                                    required
                                  />
                                </div>

                                <TextField
                                  label="Qty"
                                  name={`items.${index}.quantity`}
                                  type="number"
                                  value={item.quantity}
                                  onChange={handleChange}
                                  onBlur={handleBlur}
                                  error={touched.items?.[index]?.quantity && errors.items?.[index]?.quantity}
                                  required
                                />

                                <TextField
                                  label="Discount/Unit"
                                  name={`items.${index}.discount`}
                                  type="number"
                                  value={item.discount}
                                  onChange={handleChange}
                                  onBlur={handleBlur}
                                  error={touched.items?.[index]?.discount && errors.items?.[index]?.discount}
                                />
                              </div>

                              <div className="flex items-center gap-4 w-full md:w-auto self-end md:self-center justify-between md:justify-start pt-2 md:pt-0">
                                <div className="text-right select-none min-w-[80px]">
                                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Line Total</span>
                                  <span className="text-sm font-bold text-slate-900">₹ {lineTotal.toFixed(2)}</span>
                                </div>
                                {values.items.length > 1 && (
                                  <Button
                                    type="button"
                                    variant="text"
                                    onClick={() => remove(index)}
                                    className="text-red-500 hover:bg-red-50 p-2 rounded-lg"
                                    startIcon={<Trash2 className="h-4 w-4" />}
                                  />
                                )}
                              </div>

                              {/* Alert warnings for quantity breaches */}
                              {selectedProd && selectedProd.quantity < item.quantity && (
                                <div className="w-full text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200 font-semibold flex items-center gap-2 select-none md:col-span-full">
                                  <AlertTriangle className="h-4 w-4 animate-pulse text-red-500 shrink-0" />
                                  <span>Warning: Stock deficit! Current stock: {selectedProd.quantity} {selectedProd.unit}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        <Button
                          type="button"
                          variant="outline"
                          startIcon={<Plus className="h-4 w-4" />}
                          onClick={() => push({ productId: '', quantity: 1, discount: 0 })}
                        >
                          Add Item Row
                        </Button>
                      </div>
                    )}
                  </FieldArray>
                </Card>
              </div>

              {/* Right Panel: Invoice calculations summary */}
              <div className="space-y-6">
                <Card title="Summary Panel" subtitle="Recalculated pricing structures">
                  <div className="space-y-3 select-none text-xs border-b border-slate-100 pb-4">
                    <div className="flex justify-between font-semibold text-slate-500">
                      <span>Subtotal (Before Tax)</span>
                      <span>₹ {summary.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-slate-500">
                      <span>Discounts Applied</span>
                      <span className="text-emerald-600">- ₹ {summary.discountTotal.toFixed(2)}</span>
                    </div>
                    {summary.cgst > 0 && (
                      <div className="flex justify-between font-medium text-slate-400 pl-2">
                        <span>CGST Split</span>
                        <span>₹ {summary.cgst.toFixed(2)}</span>
                      </div>
                    )}
                    {summary.sgst > 0 && (
                      <div className="flex justify-between font-medium text-slate-400 pl-2">
                        <span>SGST Split</span>
                        <span>₹ {summary.sgst.toFixed(2)}</span>
                      </div>
                    )}
                    {summary.igst > 0 && (
                      <div className="flex justify-between font-medium text-slate-400 pl-2">
                        <span>IGST Split</span>
                        <span>₹ {summary.igst.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-slate-800 text-sm pt-2 border-t border-dashed border-slate-200">
                      <span>Grand Total</span>
                      <span>₹ {summary.grandTotal.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4">
                    <TextField
                      label="Paid Amount (Cash Collected)"
                      name="paidAmount"
                      type="number"
                      value={values.paidAmount}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={touched.paidAmount && errors.paidAmount}
                      required
                    />

                    <Select
                      label="Payment Channel"
                      name="paymentMethod"
                      value={values.paymentMethod}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      options={[
                        { value: 'CASH', label: 'Cash Payment' },
                        { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                        { value: 'UPI', label: 'UPI QR Payment' },
                        { value: 'CARD', label: 'Credit/Debit Card' },
                        { value: 'CREDIT', label: 'Credit Account (Owed Balance)' },
                      ]}
                      error={touched.paymentMethod && errors.paymentMethod}
                      required
                    />

                    <div className="flex justify-between items-center text-xs bg-slate-50 border border-slate-200 p-3 rounded-xl select-none font-semibold">
                      <span className="text-slate-500">Balance Due:</span>
                      <span className={summary.dueAmount > 0 ? 'text-red-500 font-bold' : 'text-slate-400'}>
                        ₹ {summary.dueAmount.toFixed(2)}
                      </span>
                    </div>

                    <TextField
                      label="Invoicing Remarks"
                      name="notes"
                      value={values.notes}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="e.g. Delivered to site"
                      error={touched.notes && errors.notes}
                    />

                    <Button
                      type="submit"
                      variant="primary"
                      className="w-full py-3 text-sm"
                      loading={isCreating}
                      disabled={(() => {
                        const qtyTotals = {};
                        for (const item of values.items) {
                          if (!item.productId) continue;
                          qtyTotals[item.productId] = (qtyTotals[item.productId] || 0) + (Number(item.quantity) || 0);
                        }
                        return Object.entries(qtyTotals).some(([pid, totalQty]) => {
                          const prod = getProductLookup(pid);
                          return prod && prod.quantity < totalQty;
                        });
                      })()}
                    >
                      Record Sale & Generate Invoice
                    </Button>
                  </div>
                </Card>
              </div>
            </Form>
          );
        }}
      </Formik>

      {/* Quick Add Customer Modal */}
      <Modal
        isOpen={isAddCustomerOpen}
        onClose={() => {
          setIsAddCustomerOpen(false);
          setPrefillCustomer({ name: '', mobile: '' });
        }}
        title="Add New Customer"
        size="md"
      >
        <Formik
          initialValues={{
            name: prefillCustomer.name,
            mobile: prefillCustomer.mobile,
            email: '',
            city: '',
            state: '',
            gstNumber: '',
            address: '',
          }}
          enableReinitialize
          validationSchema={customerSchema}
          onSubmit={handleQuickAddCustomer}
        >
          {({ values, errors, touched, handleChange, handleBlur, setFieldValue }) => (
            <Form className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  label="GSTIN Number"
                  name="gstNumber"
                  value={values.gstNumber}
                  onChange={(e) => setFieldValue('gstNumber', e.target.value.toUpperCase())}
                  onBlur={handleBlur}
                  placeholder="15-digit GSTIN"
                  error={touched.gstNumber && errors.gstNumber}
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
                <div className="sm:col-span-2">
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
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setIsAddCustomerOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={isCreatingCustomer}>
                  Save &amp; Select Customer
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Modal>

      {/* Inline Customer Ledger / Billed Invoices Drawer */}
      <CustomerLedgerDrawer
        customerId={ledgerCustomerId}
        onClose={() => setLedgerCustomerId(null)}
      />
    </div>
  );
};

export default SalesForm;
