import api from './api';

export const analyticsService = {
  getWorkspaceAnalytics: async (workspaceId) => {
    const { data } = await api.get(`/workspaces/${workspaceId}/analytics`);
    return data.data;
  },
};
