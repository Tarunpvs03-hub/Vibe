import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { Trash2, Check, CheckCheck, Copy } from 'lucide-react'
import { useState } from 'react'
import Avatar from '../ui/Avatar'
import api from '../../services/api'
import { useChatStore } from '../../store/chatStore'
import toast from 'react-hot-toast'

function formatTime(date) {
  return format(new Date(date), 'h:mm a')
}

export default function MessageBubble({
  message,
  isOwn,
  showAvatar,
  conversationType,
  conversationId,
  onImageClick,
}) {
  const [hovered, setHovered] = useState(false)
  const { deleteMessage } = useChatStore()

  if (message.deletedAt) {
    return (
      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} px-2`}>
        <span className="text-xs text-subtle italic py-1 px-3">Message deleted</span>
      </div>
    )
  }

  const handleDelete = async () => {
    try {
      const convKey = `${conversationType}:${conversationId}`
      if (conversationType === 'channel') {
        await api.delete(`/channels/${conversationId}/messages/${message.id}`)
      } else {
        await api.delete(`/messages/${message.id}`)
      }
      deleteMessage(convKey, message.id)
    } catch {
      toast.error('Could not delete message')
    }
  }

  const handleCopy = () => {
    if (!message.content) return
    navigator.clipboard.writeText(message.content)
    toast.success('Copied to clipboard')
  }

  const sender = message.sender
  const name = sender?.displayName || sender?.username

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={`group flex items-end gap-2.5 ${isOwn ? 'flex-row-reverse' : ''} ${
        showAvatar ? 'mt-3' : 'mt-0.5'
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {!isOwn && (
        <div className="flex-shrink-0 w-7">
          {showAvatar ? <Avatar src={sender?.avatarUrl} name={name} size={28} /> : null}
        </div>
      )}

      <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[78%] sm:max-w-[66%]`}>
        {showAvatar && !isOwn && (
          <div className="flex items-baseline gap-2 mb-1 ml-1">
            <span className="text-xs font-semibold text-main">{name}</span>
            <span className="text-[11px] text-subtle">{formatTime(message.createdAt)}</span>
          </div>
        )}

        <div className="relative">
          <div
            className={`rounded-2xl overflow-hidden ${
              message.imageUrl && !message.content
                ? 'border border-theme shadow-card'
                : isOwn
                ? 'bubble-own rounded-br-sm'
                : 'bubble-peer rounded-bl-sm'
            }`}
          >
            {message.imageUrl && (
              <button
                type="button"
                onClick={() => onImageClick?.(message.imageUrl)}
                className="block cursor-zoom-in"
              >
                <img
                  src={message.imageUrl}
                  alt="Shared media"
                  className="max-w-xs max-h-72 object-cover hover:opacity-95 transition-opacity"
                  loading="lazy"
                />
              </button>
            )}
            {message.content && (
              <div className="px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words">
                {message.content}
              </div>
            )}
          </div>

          {hovered && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`absolute top-1/2 -translate-y-1/2 ${
                isOwn ? 'right-full mr-2' : 'left-full ml-2'
              } flex items-center gap-1 z-10`}
            >
              {message.content && (
                <button
                  onClick={handleCopy}
                  title="Copy text"
                  className="p-1.5 rounded-lg card-surface text-muted hover:text-main transition-colors"
                >
                  <Copy size={12} />
                </button>
              )}
              {isOwn && (
                <button
                  onClick={handleDelete}
                  title="Delete message"
                  className="p-1.5 rounded-lg card-surface text-muted hover:text-red-500 transition-colors"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </motion.div>
          )}
        </div>

        {isOwn && showAvatar && (
          <div className="flex items-center gap-1 mt-1 mr-1">
            <span className="text-[11px] text-subtle">{formatTime(message.createdAt)}</span>
            {conversationType === 'dm' &&
              (message.isRead ? (
                <CheckCheck size={13} className="text-[var(--primary)]" />
              ) : (
                <Check size={13} className="text-subtle" />
              ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}
