import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('sfo_access_token') || localStorage.getItem('sfo_token')
    if (token && !token.startsWith('demo-token-')) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('sfo_access_token')
      localStorage.removeItem('sfo_refresh_token')
      localStorage.removeItem('sfo_auth_user')
      localStorage.removeItem('sfo_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
