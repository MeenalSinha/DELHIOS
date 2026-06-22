import axios from 'axios'
import Cookies from 'js-cookie'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const apiClient = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor — attach JWT
apiClient.interceptors.request.use((config) => {
  const token = Cookies.get('delhios_token') || (typeof window !== 'undefined' ? localStorage.getItem('delhios_token') : null)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor — handle 401
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      Cookies.remove('delhios_token')
      if (typeof window !== 'undefined') {
        localStorage.removeItem('delhios_token')
        localStorage.removeItem('delhios_user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// ─── Auth ──────────────────────────────────────────────────────────────────

export const authAPI = {
  login: async (email: string, password: string) => {
    const params = new URLSearchParams({ username: email, password })
    const { data } = await apiClient.post('/auth/login', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    })
    return data
  },
  me: async () => {
    const { data } = await apiClient.get('/auth/me')
    return data
  },
  updatePreferences: async (preferred_language: string) => {
    const { data } = await apiClient.patch('/auth/me/preferences', { preferred_language })
    return data
  },
}

// ─── Complaints ────────────────────────────────────────────────────────────

export const complaintsAPI = {
  list: async (params?: Record<string, any>) => {
    const { data } = await apiClient.get('/complaints', { params })
    return data
  },
  get: async (id: string) => {
    const { data } = await apiClient.get(`/complaints/${id}`)
    return data
  },
  create: async (payload: any) => {
    const { data } = await apiClient.post('/complaints', payload)
    return data
  },
  update: async (id: string, payload: any) => {
    const { data } = await apiClient.patch(`/complaints/${id}`, payload)
    return data
  },
  stats: async () => {
    const { data } = await apiClient.get('/complaints/stats')
    return data
  },
  mapData: async (params?: Record<string, any>) => {
    const { data } = await apiClient.get('/complaints/map', { params })
    return data
  },
}

// ─── Wards ─────────────────────────────────────────────────────────────────

export const wardsAPI = {
  list: async () => {
    const { data } = await apiClient.get('/wards')
    return data
  },
  mapData: async () => {
    const { data } = await apiClient.get('/wards/map-data')
    return data
  },
  get: async (id: string) => {
    const { data } = await apiClient.get(`/wards/${id}`)
    return data
  },
}

// ─── Departments ───────────────────────────────────────────────────────────

export const departmentsAPI = {
  list: async () => {
    const { data } = await apiClient.get('/departments')
    return data
  },
}

// ─── Predictions (PRAHARI) ─────────────────────────────────────────────────

export const predictionsAPI = {
  list: async (params?: Record<string, any>) => {
    const { data } = await apiClient.get('/predictions', { params })
    return data
  },
  highRisk: async () => {
    const { data } = await apiClient.get('/predictions/high-risk')
    return data
  },
}

// ─── Root Cause (CivicDNA) ─────────────────────────────────────────────────

export const rootCauseAPI = {
  list: async () => {
    const { data } = await apiClient.get('/root-cause')
    return data
  },
}

// ─── Analytics ────────────────────────────────────────────────────────────

export const analyticsAPI = {
  trends: async (days = 30) => {
    const { data } = await apiClient.get('/analytics/trends', { params: { days } })
    return data
  },
  heatmap: async () => {
    const { data } = await apiClient.get('/analytics/heatmap')
    return data
  },
  cityHealth: async () => {
    const { data } = await apiClient.get('/analytics/city-health')
    return data
  },
}

// ─── Copilot ──────────────────────────────────────────────────────────────

export const copilotAPI = {
  chat: async (message: string, history: any[] = []) => {
    const { data } = await apiClient.post('/copilot/chat', { message, history })
    return data
  },
  suggestions: async () => {
    const { data } = await apiClient.get('/copilot/suggested-queries')
    return data
  },
}

// ─── Reports ──────────────────────────────────────────────────────────────

export const reportsAPI = {
  dailyBriefing: async () => {
    const { data } = await apiClient.get('/reports/daily-briefing')
    return data
  },
}

// ─── Health Index ─────────────────────────────────────────────────────────

export const healthIndexAPI = {
  list: async () => {
    const { data } = await apiClient.get('/health-index')
    return data
  },
}

// ─── Resources ────────────────────────────────────────────────────────────

export const resourcesAPI = {
  list: async () => {
    const { data } = await apiClient.get('/resources')
    return data
  },
}

// ─── Escalations ──────────────────────────────────────────────────────────

export const escalationsAPI = {
  list: async () => {
    const { data } = await apiClient.get('/escalations')
    return data
  },
}

// ─── Notifications ────────────────────────────────────────────────────────

export const notificationsAPI = {
  list: async () => {
    const { data } = await apiClient.get('/notifications')
    return data
  },
}
