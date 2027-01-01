import axiosClient from './axiosClient';

export const salesApi = {
  getSales: (params, config = {}) => axiosClient.get('/sales', { params, ...config }),
  getSaleById: (id) => axiosClient.get(`/sales/${id}`),
  getPublicSaleById: (id) => axiosClient.get(`/sales/public/${id}`),
  createSale: (data) => axiosClient.post('/sales', data),
  cancelSale: (id) => axiosClient.post(`/sales/${id}/return`),
  partialReturnSale: (id, data) => axiosClient.post(`/sales/${id}/partial-return`, data),
  getSaleReturns: (id) => axiosClient.get(`/sales/${id}/returns`),
};

export default salesApi;
