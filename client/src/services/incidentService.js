import api from './api';

export const incidentService = {
  listIncidents: async (workspaceId, params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get(`/workspaces/${workspaceId}/incidents`, { params: cleanParams });
    return {
      incidents: data.data.incidents,
      pagination: data.meta?.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 },
    };
  },
  createIncident: async (workspaceId, payload) => {
    const hasFiles = payload.attachments && payload.attachments.length > 0;
    let body = payload;
    let headers = {};

    if (hasFiles) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, val]) => {
        if (key === 'attachments') {
          Array.from(val).forEach((file) => formData.append('attachments', file));
        } else if (val !== undefined && val !== null && val !== '') {
          formData.append(key, val);
        }
      });
      body = formData;
      headers = { 'Content-Type': 'multipart/form-data' };
    }

    const { data } = await api.post(`/workspaces/${workspaceId}/incidents`, body, { headers });
    return data.data.incident;
  },
  getIncident: async (incidentId) => {
    const { data } = await api.get(`/incidents/${incidentId}`);
    return data.data;
  },
  updateIncident: async (incidentId, payload) => {
    const { data } = await api.patch(`/incidents/${incidentId}`, payload);
    return data.data.incident;
  },
  deleteIncident: async (incidentId) => {
    const { data } = await api.delete(`/incidents/${incidentId}`);
    return data;
  },
  listComments: async (incidentId) => {
    const { data } = await api.get(`/incidents/${incidentId}/comments`);
    return data.data.comments;
  },
  addComment: async (incidentId, payload) => {
    const { data } = await api.post(`/incidents/${incidentId}/comments`, payload);
    return data.data.comment;
  },
  listActivities: async (incidentId) => {
    const { data } = await api.get(`/incidents/${incidentId}/activities`);
    return data.data.activities;
  },
  exportCsv: async (workspaceId) => {
    const response = await api.get(`/workspaces/${workspaceId}/incidents/export`, {
      responseType: 'blob',
    });
    return response.data;
  },
};
