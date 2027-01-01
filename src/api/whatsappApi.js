import axiosClient from './axiosClient';

export const whatsappApi = {
  getStatus: () => axiosClient.get('/whatsapp/status'),
  initialize: () => axiosClient.post('/whatsapp/initialize'),
  logout: () => axiosClient.post('/whatsapp/logout'),
  toggleAutoSend: (enabled) => axiosClient.post('/whatsapp/auto-send', { enabled }),
  sendTestMessage: (data) => axiosClient.post('/whatsapp/test', data),
  sendPaymentReminder: (customerId) => axiosClient.post(`/whatsapp/remind-due/${customerId}`),

  // Owner-only customer broadcasts
  getBroadcastAudience: (params) => axiosClient.get('/whatsapp/broadcasts/audience', { params }),
  createBroadcast: (formData) => axiosClient.post('/whatsapp/broadcasts', formData),
  getBroadcasts: (params) => axiosClient.get('/whatsapp/broadcasts', { params }),
  getBroadcastById: (id) => axiosClient.get(`/whatsapp/broadcasts/${id}`),
  cancelBroadcast: (id) => axiosClient.post(`/whatsapp/broadcasts/${id}/cancel`),
};

export default whatsappApi;
