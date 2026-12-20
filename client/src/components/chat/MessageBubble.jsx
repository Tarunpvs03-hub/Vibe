import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { Trash2, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import Avatar from '../ui/Avatar'
import api from '../../services/api'
import { useChatStore } from '../../store/chatStore'
import toast from 'react-hot-toast'

function formatTime(date) {
  return format(new Date(date), 'h:mm a')
}

function renderInlineFormatting(text, isOwnBubble) {
  const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className={`px-1.5 py-0.5 rounded text-[12px] mono ${
            isOwnBubble
              ? 'bg-white/20 text-white'
              : 'bg-alt border border-theme text-[var(--primary-text)]'
          }`}
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return part
  })
}

function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false)

  const copyCode = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="my-1.5 rounded-xl overflow-hidden border border-slate-700/80 bg-[#0b1120] text-slate-100 text-left shadow-card">
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/90 border-b border-slate-800 text-[11px] text-slate-400">
        <span className="mono uppercase tracking-wider">{lang || 'code'}</span>
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? <Check size={11} className="text-teal-400" /> : <Copy size={11} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs leading-relaxed mono">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function MessageContent({ content, isOwnBubble = false }) {
  if (!content) return null
  const segments = content.split(/(```[\w-]*\n?[\s\S]*?```)/g)

  return (
    <div className="space-y-1.5">
      {segments.map((seg, idx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3)
          const firstNewline = inner.indexOf('\n')
          const lang = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : ''
          const code = (firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner).trimEnd()
          return <CodeBlock key={idx} lang={lang} code={code} />
        }
        if (!seg.trim() && segments.length > 1) return null
        return (
          <div key={idx} className="whitespace-pre-wrap break-words">
            {renderInlineFormatting(seg, isOwnBubble)}
          </div>
        )
      })}
    </div>
  )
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
      <div className={`flex ${conversationType === 'channel' || !isOwn ? 'justify-start' : 'justify-end'} px-2`}>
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

  // Workspace feed layout for channels (left-aligned rows, no WhatsApp speech bubbles)
  if (conversationType === 'channel') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`group relative flex items-start gap-3 rounded-xl px-2.5 py-1 transition-colors hover:bg-surface/80 ${
          showAvatar ? 'mt-2.5 pt-2' : 'mt-0.5'
        }`}
      >
        <div className="flex-shrink-0 w-8 flex justify-center">
          {showAvatar ? (
            <Avatar src={sender?.avatarUrl} name={name} size={32} />
          ) : (
            <span className="opacity-0 group-hover:opacity-100 text-[10px] text-subtle pt-1 transition-opacity">
              {format(new Date(message.createdAt), 'h:mm')}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          {showAvatar && (
            <div className="flex items-baseline gap-2 mb-0.5">
              <span className="text-xs font-semibold text-main">{name}</span>
              {isOwn && (
                <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-[var(--primary-soft)] text-[var(--primary-text)]">
                  you
                </span>
              )}
              <span className="text-[11px] text-subtle">{formatTime(message.createdAt)}</span>
            </div>
          )}

          {message.imageUrl && (
            <button
              type="button"
              onClick={() => onImageClick?.(message.imageUrl)}
              className="block my-1 cursor-zoom-in"
            >
              <img
                src={message.imageUrl}
                alt="Shared media"
                className="max-w-xs max-h-72 rounded-xl border border-theme object-cover hover:opacity-95 transition-opacity"
                loading="lazy"
              />
            </button>
          )}

          {message.content && (
            <div className="text-sm leading-relaxed text-main/95">
              <MessageContent content={message.content} />
            </div>
          )}
        </div>

        {hovered && (
          <div className="flex items-center gap-1 self-start">
            {message.content && (
              <button
                onClick={handleCopy}
                title="Copy text"
                className="p-1.5 rounded-lg card-surface text-muted hover:text-main transition-colors cursor-pointer"
              >
                <Copy size={12} />
              </button>
            )}
            {isOwn && (
              <button
                onClick={handleDelete}
                title="Delete message"
                className="p-1.5 rounded-lg card-surface text-muted hover:text-red-500 transition-colors cursor-pointer"
              >
                <Trash2 size={12} />
              </button>
            )}
          </div>
        )}
      </motion.div>
    )
  }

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
              <div className="px-4 py-2.5 text-sm leading-relaxed">
                <MessageContent content={message.content} isOwnBubble={isOwn} />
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
          <div className="flex items-center gap-1.5 mt-1 mr-1">
            <span className="text-[11px] text-subtle">{formatTime(message.createdAt)}</span>
            <span
              className={`text-[10px] font-medium ${
                message.isRead ? 'text-[var(--primary)]' : 'text-subtle'
              }`}
            >
              {message.isRead ? '· Seen' : '· Sent'}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  )
}
