import { defineStore } from 'pinia'
import { userApi } from '@/api'

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null,
    initialized: false,
  }),
  getters: {
    isLoggedIn: (state) => !!state.user,
  },
  actions: {
    async bootstrap() {
      if (this.initialized) return this.user
      try {
        this.user = await userApi.me()
      } catch {
        this.user = null
      } finally {
        this.initialized = true
      }
      return this.user
    },
    async login(payload) {
      const user = await userApi.login(payload)
      this.user = user
      this.initialized = true
      return user
    },
    async register(payload) {
      return userApi.register(payload)
    },
    async updateProfile(payload) {
      const user = await userApi.updateProfile(payload)
      this.user = { ...this.user, ...user }
      return user
    },
    async changePassword(payload) {
      return userApi.changePassword(payload)
    },
    async logout() {
      try {
        await userApi.logout()
      } finally {
        this.clear()
      }
    },
    clear() {
      this.user = null
      this.initialized = true
    },
  },
})
