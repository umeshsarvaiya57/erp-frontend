import axiosClient from './axiosClient';

export const employeeApi = {
  getEmployees: (params) => axiosClient.get('/employees', { params }),
  createEmployee: (data) => axiosClient.post('/employees', data),
  updateEmployee: (id, data) => axiosClient.put(`/employees/${id}`, data),
};

export default employeeApi;
