import { api } from './http'

export const resourcesApi = {
  list: (params) => api.get('/resources', { params }),
  get: (id) => api.get(`/resources/${id}`),
  availability: (id, params) => api.get(`/resources/${id}/availability`, { params }),
  create: (resource) => api.post('/resources', resource),
  update: (id, resource) => api.patch(`/resources/${id}`, resource),
  deactivate: (id) => api.delete(`/resources/${id}`),
  activate: (id) => api.patch(`/resources/${id}/activate`),
}
