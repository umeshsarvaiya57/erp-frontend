import axiosClient from './axiosClient';

export const expenseApi = {
  getExpenses: (params) => axiosClient.get('/expenses', { params }),
  createExpense: (data) => axiosClient.post('/expenses', data),
  updateExpense: (id, data) => axiosClient.put(`/expenses/${id}`, data),
  deleteExpense: (id) => axiosClient.delete(`/expenses/${id}`),
};

export default expenseApi;
