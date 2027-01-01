import axiosClient from './axiosClient';

export const supplierApi = {
  getSuppliers: (params) => axiosClient.get('/suppliers', { params }),
  getSupplierById: (id) => axiosClient.get(`/suppliers/${id}`),
  getSupplierLedger: (id) => axiosClient.get(`/suppliers/${id}/ledger`),
  recordSupplierPayment: (id, data) => axiosClient.post(`/suppliers/${id}/payments`, data),
  createSupplier: (data) => axiosClient.post('/suppliers', data),
  updateSupplier: (id, data) => axiosClient.put(`/suppliers/${id}`, data),
  deleteSupplier: (id) => axiosClient.delete(`/suppliers/${id}`),
};

export default supplierApi;
