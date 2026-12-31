import axiosClient from './axiosClient';

export const reportApi = {
  getFinancialReport: (params) => axiosClient.get('/reports/financial', { params }),
};

export default reportApi;
