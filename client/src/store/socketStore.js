import { create } from 'zustand'
import { io } from 'socket.io-client'

export const useSocketStore = create((set, get) => ({
  socket: null,
  connected: false,
  onlineUsers: new Set(),

  connect: (token) => {
    const { socket } = get()
    if (socket?.connected) return

    const newSocket = io(import.meta.env.VITE_API_URL || '', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    })

    newSocket.on('connect', () => {
      set({ connected: true })
    })

    newSocket.on('disconnect', () => {
      set({ connected: false })
    })

    newSocket.on('users:online_list', ({ userIds }) => {
      set({ onlineUsers: new Set(userIds || []) })
    })

    newSocket.on('user:online', ({ userId, isOnline }) => {
      set((state) => {
        const online = new Set(state.onlineUsers)
        if (isOnline) online.add(userId)
        else online.delete(userId)
        return { onlineUsers: online }
      })
    })

    set({ socket: newSocket })
  },

  disconnect: () => {
    const { socket } = get()
    if (socket) {
      socket.disconnect()
      set({ socket: null, connected: false, onlineUsers: new Set() })
    }
  },

  isUserOnline: (userId) => {
    return get().onlineUsers.has(userId)
  },
}))
