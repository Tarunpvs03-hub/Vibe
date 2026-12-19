import { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import Sidebar from '../components/layout/Sidebar'
import ChatWindow from '../components/chat/ChatWindow'
import WelcomePane from '../components/chat/WelcomePane'
import ProfileModal from '../components/chat/ProfileModal'
import QuickSwitcherModal from '../components/chat/QuickSwitcherModal'
import { useChatStore } from '../store/chatStore'
import { useSocketStore } from '../store/socketStore'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

export default function ChatLayout() {
  const [showProfile, setShowProfile] = useState(false)
  const [showQuickSwitcher, setShowQuickSwitcher] = useState(false)
  const { activeConversation } = useChatStore()
  const { socket } = useSocketStore()
  const { user } = useAuthStore()
  const {
    addMessage,
    deleteMessage,
    markConversationRead,
    incrementUnread,
    setTyping,
  } = useChatStore()
  const queryClient = useQueryClient()

  // Ctrl+K / Cmd+K Quick Switcher
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setShowQuickSwitcher((p) => !p)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Global socket listeners
  useEffect(() => {
    if (!socket || !user) return

    const onMessageNew = ({ message }) => {
      const key =
        message.senderId === user.id
          ? `dm:${message.receiverId}`
          : `dm:${message.senderId}`
      addMessage(key, message)
      if (message.senderId !== user.id) {
        incrementUnread(key)
      }
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    }

    const onChannelMessage = ({ message }) => {
      const key = `channel:${message.channelId}`
      addMessage(key, message)
      if (message.senderId !== user.id) {
        incrementUnread(key)
      }
    }

    const onMessageDeleted = ({ messageId, senderId, receiverId }) => {
      const partnerId = senderId === user.id ? receiverId : senderId
      deleteMessage(`dm:${partnerId}`, messageId)
    }

    const onChannelMessageDeleted = ({ channelId, messageId }) => {
      deleteMessage(`channel:${channelId}`, messageId)
    }

    const onMessagesRead = ({ readBy }) => {
      markConversationRead(`dm:${readBy}`, user.id)
    }

    const onTypingStart = ({ senderId }) => {
      setTyping(`dm:${senderId}`, senderId, true)
    }

    const onTypingStop = ({ senderId }) => {
      setTyping(`dm:${senderId}`, senderId, false)
    }

    const onChannelTypingStart = ({ channelId, senderId }) => {
      if (senderId === user.id) return
      setTyping(`channel:${channelId}`, senderId, true)
    }

    const onChannelTypingStop = ({ channelId, senderId }) => {
      setTyping(`channel:${channelId}`, senderId, false)
    }

    const onFriendRequest = ({ from }) => {
      toast(`${from.displayName || from.username} sent you a friend request`, {
        icon: '👋',
      })
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
    }

    const onFriendAccepted = ({ by }) => {
      toast.success(`${by.displayName || by.username} accepted your friend request!`)
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
    }

    socket.on('message:new', onMessageNew)
    socket.on('channel:message', onChannelMessage)
    socket.on('message:deleted', onMessageDeleted)
    socket.on('channel:message:deleted', onChannelMessageDeleted)
    socket.on('messages:read', onMessagesRead)
    socket.on('typing:start', onTypingStart)
    socket.on('typing:stop', onTypingStop)
    socket.on('channel:typing:start', onChannelTypingStart)
    socket.on('channel:typing:stop', onChannelTypingStop)
    socket.on('friend:request', onFriendRequest)
    socket.on('friend:accepted', onFriendAccepted)

    return () => {
      socket.off('message:new', onMessageNew)
      socket.off('channel:message', onChannelMessage)
      socket.off('message:deleted', onMessageDeleted)
      socket.off('channel:message:deleted', onChannelMessageDeleted)
      socket.off('messages:read', onMessagesRead)
      socket.off('typing:start', onTypingStart)
      socket.off('typing:stop', onTypingStop)
      socket.off('channel:typing:start', onChannelTypingStart)
      socket.off('channel:typing:stop', onChannelTypingStop)
      socket.off('friend:request', onFriendRequest)
      socket.off('friend:accepted', onFriendAccepted)
    }
  }, [socket, user, addMessage, deleteMessage, markConversationRead, incrementUnread, setTyping, queryClient])

  return (
    <div className="flex h-screen bg-page overflow-hidden">
      <Sidebar
        onProfileClick={() => setShowProfile(true)}
        onOpenQuickSwitcher={() => setShowQuickSwitcher(true)}
      />

      <main className="flex-1 flex overflow-hidden">
        {activeConversation ? (
          <ChatWindow conversation={activeConversation} />
        ) : (
          <WelcomePane onOpenQuickSwitcher={() => setShowQuickSwitcher(true)} />
        )}
      </main>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      {showQuickSwitcher && <QuickSwitcherModal onClose={() => setShowQuickSwitcher(false)} />}
    </div>
  )
}
