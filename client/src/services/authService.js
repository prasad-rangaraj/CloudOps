import api from './api';

export const authService = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data.data;
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data.data;
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  },
  updateProfile: async (payload) => {
    const { data } = await api.patch('/auth/profile', payload);
    return data.data.user;
  },
  changePassword: async (payload) => {
    const { data } = await api.patch('/auth/password', payload);
    return data;
  },
};
