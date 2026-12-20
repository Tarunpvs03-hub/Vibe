import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, isToday, isYesterday, isSameDay } from 'date-fns'
import { Hash, ChevronDown, Info, Users, Menu, NotebookPen } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'
import { useChatStore } from '../../store/chatStore'
import { useAuthStore } from '../../store/authStore'
import { useSocketStore } from '../../store/socketStore'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import TypingIndicator from './TypingIndicator'
import InfoDrawer from './InfoDrawer'
import RoomPadDrawer from './RoomPadDrawer'
import Avatar from '../ui/Avatar'
import OnlineDot from '../ui/OnlineDot'
import ImageLightbox from '../ui/ImageLightbox'

function formatDateDivider(date) {
  const d = new Date(date)
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMMM d, yyyy')
}

export default function ChatWindow({ conversation }) {
  const { type, id, name, description, partner } = conversation
  const { user } = useAuthStore()
  const { socket, isUserOnline } = useSocketStore()
  const { messages, setMessages, addMessage, typingUsers, setMobileSidebarOpen } = useChatStore()
  const queryClient = useQueryClient()
  const messagesEndRef = useRef(null)
  const [showScrollDown, setShowScrollDown] = useState(false)
  const [showInfo, setShowInfo] = useState(false)
  const [showPad, setShowPad] = useState(false)
  const [lightboxImage, setLightboxImage] = useState(null)

  const convKey = `${type}:${id}`

  const { isLoading } = useQuery({
    queryKey: ['messages', convKey],
    queryFn: async () => {
      const url = type === 'dm' ? `/messages/${id}` : `/channels/${id}/messages`
      const { data } = await api.get(url)
      setMessages(convKey, data.messages)
      return data.messages
    },
    enabled: !!id,
  })

  const currentMessages = messages[convKey] || []
  const typingSet = typingUsers[convKey] || new Set()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [currentMessages.length, convKey])

  useEffect(() => {
    if (socket && type === 'channel') {
      socket.emit('channel:join', { channelId: id })
    }
  }, [socket, type, id])

  useEffect(() => {
    if (socket && type === 'dm' && id) {
      socket.emit('messages:read', { senderId: id })
    }
  }, [socket, type, id, currentMessages.length])

  const sendMessage = async (content, imageUrl) => {
    const url = type === 'dm' ? `/messages/${id}` : `/channels/${id}/messages`
    const { data } = await api.post(url, {
      content,
      imageUrl,
      messageType: imageUrl ? 'IMAGE' : 'TEXT',
    })
    addMessage(convKey, data.message)
    queryClient.invalidateQueries({ queryKey: ['conversations'] })
    queryClient.invalidateQueries({ queryKey: ['channels'] })
  }

  const isOnline = type === 'dm' ? isUserOnline(id) || partner?.isOnline : false

  return (
    <div className="flex-1 flex h-full overflow-hidden bg-page relative">
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Header */}
        <div className="flex-shrink-0 flex items-center gap-3 px-4 sm:px-6 py-3.5 border-b border-theme bg-surface">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="md:hidden p-2 -ml-1 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
          >
            <Menu size={18} />
          </button>

          {type === 'channel' ? (
            <>
              <div className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)] flex items-center justify-center flex-shrink-0">
                <Hash size={16} />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm truncate">{name}</h2>
                {description && <p className="text-xs text-muted truncate">{description}</p>}
              </div>
            </>
          ) : (
            <>
              <div className="relative flex-shrink-0">
                <Avatar src={partner?.avatarUrl} name={name} size={36} />
                <OnlineDot online={isOnline} />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm truncate">{name}</h2>
                <p
                  className={`text-xs ${
                    isOnline ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-muted'
                  }`}
                >
                  {isOnline ? 'Active now' : 'Offline'}
                </p>
              </div>
            </>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={() => {
                setShowPad((p) => !p)
                setShowInfo(false)
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                showPad
                  ? 'bg-[var(--primary-soft)] border-[var(--primary)]/25 text-[var(--primary-text)]'
                  : 'bg-alt border-theme text-muted hover:text-main'
              }`}
            >
              <NotebookPen size={14} />
              <span className="hidden sm:inline">Live Pad</span>
            </button>
            <button
              onClick={() => {
                setShowInfo((p) => !p)
                setShowPad(false)
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                showInfo
                  ? 'bg-[var(--primary-soft)] border-[var(--primary)]/25 text-[var(--primary-text)]'
                  : 'bg-alt border-theme text-muted hover:text-main'
              }`}
            >
              {type === 'channel' ? <Users size={14} /> : <Info size={14} />}
              <span className="hidden sm:inline">{type === 'channel' ? 'Members' : 'Details'}</span>
            </button>
          </div>
        </div>

        {/* Messages */}
        <div
          className="flex-1 overflow-y-auto px-3 sm:px-6 py-5 space-y-1"
          onScroll={(e) => {
            const { scrollTop, scrollHeight, clientHeight } = e.target
            setShowScrollDown(scrollHeight - scrollTop - clientHeight > 200)
          }}
        >
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2.5 h-2.5 rounded-full bg-[var(--primary)] typing-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          ) : currentMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <div className="w-14 h-14 rounded-2xl card-surface flex items-center justify-center mb-3">
                {type === 'channel' ? (
                  <Hash size={22} className="text-[var(--primary)]" />
                ) : (
                  <Avatar src={partner?.avatarUrl} name={name} size={56} />
                )}
              </div>
              <p className="font-display font-bold text-sm mb-1">
                {type === 'channel' ? `Welcome to #${name}` : `Start chatting with ${name}`}
              </p>
              <p className="text-xs text-muted max-w-xs">
                {type === 'channel'
                  ? description || 'Send the first message in this channel.'
                  : 'Say hello or drop an image to start the conversation.'}
              </p>
            </div>
          ) : (
            <>
              {currentMessages.map((msg, i) => {
                const prev = currentMessages[i - 1]
                const showDivider =
                  i === 0 || !isSameDay(new Date(msg.createdAt), new Date(prev.createdAt))
                const showAvatar =
                  showDivider ||
                  prev?.senderId !== msg.senderId ||
                  new Date(msg.createdAt) - new Date(prev?.createdAt) > 5 * 60 * 1000

                return (
                  <div key={msg.id}>
                    {showDivider && (
                      <div className="flex items-center gap-3 my-5">
                        <div className="flex-1 h-px bg-[var(--border-color)]" />
                        <span className="text-[11px] font-medium text-muted px-3 py-1 rounded-full bg-surface border border-theme shadow-card">
                          {formatDateDivider(msg.createdAt)}
                        </span>
                        <div className="flex-1 h-px bg-[var(--border-color)]" />
                      </div>
                    )}
                    <MessageBubble
                      message={msg}
                      isOwn={msg.senderId === user.id}
                      showAvatar={showAvatar}
                      conversationType={type}
                      conversationId={id}
                      onImageClick={setLightboxImage}
                    />
                  </div>
                )
              })}
            </>
          )}

          {typingSet.size > 0 && <TypingIndicator count={typingSet.size} />}

          <div ref={messagesEndRef} />
        </div>

        {/* Scroll to bottom */}
        <AnimatePresence>
          {showScrollDown && (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="absolute right-6 bottom-24 p-2.5 rounded-full card-surface hover:border-theme-strong shadow-elevated transition-all"
            >
              <ChevronDown size={16} />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Input */}
        <MessageInput
          onSend={sendMessage}
          conversationType={type}
          conversationId={id}
          placeholder={type === 'channel' ? `Message #${name}` : `Message ${name}`}
        />
      </div>

      <AnimatePresence>
        {showPad && (
          <RoomPadDrawer
            conversation={conversation}
            onClose={() => setShowPad(false)}
            onShareToChat={sendMessage}
          />
        )}
        {showInfo && (
          <InfoDrawer
            conversation={conversation}
            messages={currentMessages}
            onClose={() => setShowInfo(false)}
            onImageClick={setLightboxImage}
          />
        )}
      </AnimatePresence>

      <ImageLightbox src={lightboxImage} onClose={() => setLightboxImage(null)} />
    </div>
  )
}
