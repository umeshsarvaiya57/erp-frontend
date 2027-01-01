import axiosClient from './axiosClient';

export const crmApi = {
  getLeads: (params) => axiosClient.get('/crm/leads', { params }),
  createLead: (data) => axiosClient.post('/crm/leads', data),
  updateLead: (id, data) => axiosClient.put(`/crm/leads/${id}`, data),
  convertLead: (id) => axiosClient.post(`/crm/leads/${id}/convert`),
  getFollowUps: (leadId) => axiosClient.get(`/crm/leads/${leadId}/followups`),
  getCustomerFollowUps: (customerId) => axiosClient.get(`/crm/customers/${customerId}/followups`),
  getAlerts: () => axiosClient.get('/crm/alerts'),
  createFollowUp: (data) => axiosClient.post('/crm/followups', data),
  updateFollowUpStatus: (id, status) => axiosClient.patch(`/crm/followups/${id}`, { status }),
  getTimeline: (params) => axiosClient.get('/crm/timeline', { params }),
};

export default crmApi;
