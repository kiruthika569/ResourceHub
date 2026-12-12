import { api } from './http'

export const dashboardApi = {
  get: () => api.get('/dashboard'),
}
