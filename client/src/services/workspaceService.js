import api from './api';

export const workspaceService = {
  listWorkspaces: async () => {
    const { data } = await api.get('/workspaces');
    return data.data.workspaces;
  },
  createWorkspace: async (payload) => {
    const { data } = await api.post('/workspaces', payload);
    return data.data.workspace;
  },
  getWorkspace: async (workspaceId) => {
    const { data } = await api.get(`/workspaces/${workspaceId}`);
    return data.data.workspace;
  },
  updateWorkspace: async (workspaceId, payload) => {
    const { data } = await api.patch(`/workspaces/${workspaceId}`, payload);
    return data.data.workspace;
  },
  deleteWorkspace: async (workspaceId) => {
    const { data } = await api.delete(`/workspaces/${workspaceId}`);
    return data;
  },
  listMembers: async (workspaceId, search = '') => {
    const { data } = await api.get(`/workspaces/${workspaceId}/members`, {
      params: search ? { search } : {},
    });
    return data.data.members;
  },
  updateMemberRole: async (workspaceId, userId, role) => {
    const { data } = await api.patch(`/workspaces/${workspaceId}/members/${userId}`, { role });
    return data.data.membership;
  },
  removeMember: async (workspaceId, userId) => {
    const { data } = await api.delete(`/workspaces/${workspaceId}/members/${userId}`);
    return data;
  },
  leaveWorkspace: async (workspaceId) => {
    const { data } = await api.delete(`/workspaces/${workspaceId}/leave`);
    return data;
  },
  createInvitation: async (workspaceId, payload) => {
    const { data } = await api.post(`/workspaces/${workspaceId}/invitations`, payload);
    return data.data;
  },
  listInvitations: async (workspaceId) => {
    const { data } = await api.get(`/workspaces/${workspaceId}/invitations`);
    return data.data.invitations;
  },
  listMyInvitations: async () => {
    const { data } = await api.get('/invitations/mine');
    return data.data.invitations;
  },
  revokeInvitation: async (workspaceId, invitationId) => {
    const { data } = await api.delete(`/workspaces/${workspaceId}/invitations/${invitationId}`);
    return data;
  },
  previewInvitation: async (token) => {
    const { data } = await api.get(`/invitations/preview/${token}`);
    return data.data.invitation;
  },
  acceptInvitation: async (token) => {
    const { data } = await api.post('/invitations/accept', { token });
    return data.data;
  },
  acceptInvitationById: async (invitationId) => {
    const { data } = await api.post(`/invitations/${invitationId}/accept`);
    return data.data;
  },
  listActivities: async (workspaceId, limit = 25) => {
    const { data } = await api.get(`/workspaces/${workspaceId}/activities`, { params: { limit } });
    return data.data.activities;
  },
};
