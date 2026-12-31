import axios from 'axios';
import { safeStorage } from '../utils/formatters';

const apiBaseUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '') || '/api';

const axiosClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor
axiosClient.interceptors.request.use(
  (config) => {
    const token = safeStorage.getItem('token');
    if (token && token !== 'null' && token !== 'undefined') {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    // If sending FormData, delete Content-Type so browser/Axios sets multipart/form-data with boundary
    if (config.data instanceof FormData && config.headers) {
      if (typeof config.headers.delete === 'function') {
        config.headers.delete('Content-Type');
      } else {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const originalRequest = error?.config || {};
    const url = originalRequest.url || '';

    if (error?.response) {
      const { status, data } = error.response;
      const isAuthOrPublic =
        url.includes('/auth/login') ||
        url.includes('/auth/forgot-password') ||
        url.includes('/auth/reset-password') ||
        url.includes('/sales/public/');

      if (status === 401 && !isAuthOrPublic && !originalRequest._retry) {
        originalRequest._retry = true;
        safeStorage.removeItem('token');
        safeStorage.removeItem('user');
        window.dispatchEvent(new Event('auth-unauthorized'));
      }

      return Promise.reject({
        message: data?.message || 'Something went wrong',
        errorCode: data?.errorCode || 'UNKNOWN_ERROR',
        status,
      });
    }

    if (error?.code === 'ERR_CANCELED') {
      return Promise.reject({ message: 'Request cancelled', errorCode: 'CANCELED', status: 0 });
    }

    return Promise.reject({
      message: 'Network error. Please check your connection.',
      errorCode: 'NETWORK_ERROR',
      status: 0,
    });
  }
);

export default axiosClient;
