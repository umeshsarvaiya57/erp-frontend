import axiosClient from './axiosClient';

export const reportApi = {
  getFinancialReport: (params) => axiosClient.get('/reports/financial', { params }),
  getDaybook: (date) => axiosClient.get('/reports/daybook', { params: date ? { date } : {} }),
  getGstr1: (params) => axiosClient.get('/reports/gstr1', { params }),
  downloadGstr1Csv: (params) => axiosClient.get('/reports/gstr1/csv', { params, responseType: 'blob' }),
  downloadEntityCsv: (entity) => axiosClient.get(`/reports/export/${entity}`, { responseType: 'blob' }),
};

export default reportApi;
