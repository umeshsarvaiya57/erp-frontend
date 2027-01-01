import axiosClient from './axiosClient';

export const quotationApi = {
  getQuotations: (params) => axiosClient.get('/quotations', { params }),
  getQuotationById: (id) => axiosClient.get(`/quotations/${id}`),
  createQuotation: (data) => axiosClient.post('/quotations', data),
  updateStatus: (id, status) => axiosClient.patch(`/quotations/${id}/status`, { status }),
  convertToSale: (id, data) => axiosClient.post(`/quotations/${id}/convert`, data),
  deleteQuotation: (id) => axiosClient.delete(`/quotations/${id}`),
};

export default quotationApi;
