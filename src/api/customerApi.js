import axiosClient from './axiosClient';

export const customerApi = {
  getCustomers: (params) => axiosClient.get('/customers', { params }),
  getCustomerById: (id) => axiosClient.get(`/customers/${id}`),
  getCustomerLedger: (id) => axiosClient.get(`/customers/${id}/ledger`),
  createCustomer: (data) => axiosClient.post('/customers', data),
  updateCustomer: (id, data) => axiosClient.put(`/customers/${id}`, data),
  deleteCustomer: (id) => axiosClient.delete(`/customers/${id}`),
  recordPayment: (id, data) => axiosClient.post(`/customers/${id}/payments`, data),
};

export default customerApi;
