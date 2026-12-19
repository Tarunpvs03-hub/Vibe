import { create } from 'zustand'

export const useChatStore = create((set, get) => ({
  activeConversation: null, // { type: 'dm' | 'channel', id, name, ... }
  messages: {}, // { [conversationKey]: Message[] }
  typingUsers: {}, // { [conversationKey]: Set<userId> }
  unreadCounts: {}, // { [conversationKey]: number }
  mobileSidebarOpen: false,

  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),

  setActiveConversation: (conversation) => {
    set({ activeConversation: conversation, mobileSidebarOpen: false })
    if (conversation) {
      const key = `${conversation.type}:${conversation.id}`
      set((state) => ({
        unreadCounts: { ...state.unreadCounts, [key]: 0 },
      }))
    }
  },

  addMessage: (conversationKey, message) => {
    set((state) => {
      const existing = state.messages[conversationKey] || []
      if (existing.some((m) => m.id === message.id)) {
        return state
      }
      return {
        messages: {
          ...state.messages,
          [conversationKey]: [...existing, message],
        },
      }
    })
  },

  setMessages: (conversationKey, messages) => {
    set((state) => ({
      messages: {
        ...state.messages,
        [conversationKey]: messages,
      },
    }))
  },

  prependMessages: (conversationKey, messages) => {
    set((state) => {
      const existing = state.messages[conversationKey] || []
      const existingIds = new Set(existing.map((m) => m.id))
      const uniqueOlder = messages.filter((m) => !existingIds.has(m.id))
      return {
        messages: {
          ...state.messages,
          [conversationKey]: [...uniqueOlder, ...existing],
        },
      }
    })
  },

  markConversationRead: (conversationKey, currentUserId) => {
    set((state) => {
      const existing = state.messages[conversationKey]
      if (!existing) return state
      return {
        messages: {
          ...state.messages,
          [conversationKey]: existing.map((m) =>
            m.senderId === currentUserId ? { ...m, isRead: true } : m
          ),
        },
      }
    })
  },

  setTyping: (conversationKey, userId, isTyping) => {
    set((state) => {
      const existing = new Set(state.typingUsers[conversationKey] || [])
      if (isTyping) existing.add(userId)
      else existing.delete(userId)
      return {
        typingUsers: { ...state.typingUsers, [conversationKey]: existing },
      }
    })
  },

  incrementUnread: (conversationKey) => {
    const { activeConversation } = get()
    const activeKey = activeConversation
      ? `${activeConversation.type}:${activeConversation.id}`
      : null
    if (activeKey === conversationKey) return

    set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [conversationKey]: (state.unreadCounts[conversationKey] || 0) + 1,
      },
    }))
  },

  deleteMessage: (conversationKey, messageId) => {
    set((state) => ({
      messages: {
        ...state.messages,
        [conversationKey]: (state.messages[conversationKey] || []).filter(
          (m) => m.id !== messageId
        ),
      },
    }))
  },
}))
