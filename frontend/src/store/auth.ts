import { create } from 'zustand'
import Cookies from 'js-cookie'
import { authAPI } from '@/lib/api'

export interface DelhiosUser {
  id: string
  email: string
  full_name: string
  role: 'citizen' | 'field_officer' | 'department_head' | 'cm_office' | 'admin'
  ward_id?: string
  department_id?: string
}

interface AuthState {
  user: DelhiosUser | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  hydrate: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email: string, password: string) => {
    const data = await authAPI.login(email, password)
    Cookies.set('delhios_token', data.access_token, { expires: 1 })
    if (typeof window !== 'undefined') {
      localStorage.setItem('delhios_token', data.access_token)
      localStorage.setItem('delhios_user', JSON.stringify(data.user))
    }
    set({ user: data.user, token: data.access_token, isAuthenticated: true, isLoading: false })
  },

  logout: () => {
    Cookies.remove('delhios_token')
    if (typeof window !== 'undefined') {
      localStorage.removeItem('delhios_token')
      localStorage.removeItem('delhios_user')
    }
    set({ user: null, token: null, isAuthenticated: false, isLoading: false })
  },

  hydrate: () => {
    if (typeof window === 'undefined') return
    const token = localStorage.getItem('delhios_token')
    const userStr = localStorage.getItem('delhios_user')
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr)
        set({ user, token, isAuthenticated: true, isLoading: false })
      } catch {
        set({ isLoading: false })
      }
    } else {
      set({ isLoading: false })
    }
  },
}))
