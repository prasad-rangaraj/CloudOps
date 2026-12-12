import api from './api';

export const notificationService = {
  listNotifications: async (params = {}) => {
    const { data } = await api.get('/notifications', { params });
    return data.data;
  },
  markAsRead: async (notificationId) => {
    const { data } = await api.patch(`/notifications/${notificationId}/read`);
    return data.data.notification;
  },
  markAllAsRead: async () => {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  },
};
