import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cloudops_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected error occurred';

    if (error?.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!['/login', '/register'].includes(currentPath)) {
        localStorage.removeItem('cloudops_token');
      }
    }

    return Promise.reject(Object.assign(new Error(message), {
      status: error?.response?.status,
      errorCode: error?.response?.data?.errorCode,
      details: error?.response?.data?.details,
    }));
  }
);

export default api;
