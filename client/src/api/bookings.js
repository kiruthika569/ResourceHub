import { api } from './http'

export const bookingsApi = {
  create: (booking) => api.post('/bookings', booking),
  mine: (params) => api.get('/bookings/mine', { params }),
  list: (params) => api.get('/bookings', { params }),
  get: (id) => api.get(`/bookings/${id}`),
  decide: (id, decision) => api.patch(`/bookings/${id}/decision`, decision),
  cancel: (id) => api.patch(`/bookings/${id}/cancel`),
}
