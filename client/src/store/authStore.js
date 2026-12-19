import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../services/api'

function parseAuthError(error, fallback) {
  const data = error.response?.data
  const fieldErrors = {}
  if (Array.isArray(data?.details)) {
    for (const d of data.details) {
      if (d.field && !fieldErrors[d.field]) {
        fieldErrors[d.field] = d.message
      }
    }
  }
  return {
    success: false,
    error: data?.error || fallback,
    fieldErrors,
  }
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true })
        try {
          const { data } = await api.post('/auth/login', { email, password })
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
          })
          return { success: true }
        } catch (error) {
          set({ isLoading: false })
          return parseAuthError(error, 'Sign in failed')
        }
      },

      register: async (username, email, password, displayName) => {
        set({ isLoading: true })
        try {
          const { data } = await api.post('/auth/register', {
            username,
            email,
            password,
            displayName,
          })
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
          })
          return { success: true }
        } catch (error) {
          set({ isLoading: false })
          return parseAuthError(error, 'Registration failed')
        }
      },

      logout: async () => {
        const { refreshToken } = get()
        try {
          await api.post('/auth/logout', { refreshToken })
        } catch {}
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false })
      },

      updateUser: (updates) => {
        set((state) => ({ user: { ...state.user, ...updates } }))
      },

      refreshAccessToken: async () => {
        const { refreshToken } = get()
        if (!refreshToken) throw new Error('No refresh token')
        const { data } = await api.post('/auth/refresh', { refreshToken })
        set({ accessToken: data.accessToken, refreshToken: data.refreshToken })
        return data.accessToken
      },
    }),
    {
      name: 'vibe-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
