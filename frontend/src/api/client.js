import axios from 'axios'

export const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecp_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const detail = error?.response?.data?.detail
    if (status === 401) {
      localStorage.removeItem('ecp_token')
      localStorage.removeItem('ecp_user')
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    }
    const message =
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail.map((d) => d.msg || d.detail || 'Invalid value').join(', ')
          : error.message || 'Request failed'
    return Promise.reject(Object.assign(error, { message }))
  },
)

export function websocketUrl(token) {
  const base = API_BASE.startsWith('http') ? API_BASE : `${window.location.origin}${API_BASE}`
  const url = new URL(base)
  const scheme = url.protocol === 'https:' ? 'wss' : 'ws'
  return `${scheme}://${url.host}${url.pathname.replace(/\/$/, '')}/ws?token=${encodeURIComponent(token)}`
}

export function downloadCsv(query) {
  const token = localStorage.getItem('ecp_token')
  return axios.get(`${API_BASE}/dashboard/export.csv${query}`, {
    responseType: 'blob',
    headers: { Authorization: `Bearer ${token}` },
  })
}
