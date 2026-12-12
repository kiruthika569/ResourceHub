import axios from 'axios'

export const TOKEN_KEY = 'resourcehub_token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      window.dispatchEvent(new Event('resourcehub:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error.response) return 'Unable to reach the server. Check your connection and try again.'
  const { status, data } = error.response
  if (status === 503) {
    return data?.message || 'The service is temporarily unavailable. Check the current state before retrying.'
  }
  if (status === 500) return 'A server error occurred. Please try again later.'
  if (status === 403) return data?.message || 'You do not have permission to do that.'
  if (status === 404) return data?.message || 'The requested item could not be found.'
  if (status === 409) return data?.message || 'The request conflicts with the current state.'
  if (status === 400) {
    const details = data?.errors?.map((item) => item.message).filter(Boolean).join(' ')
    return details || data?.message || 'Check the information you entered.'
  }
  if (status === 401) return data?.message || 'Your session has expired. Please sign in again.'
  return data?.message || fallback
}
