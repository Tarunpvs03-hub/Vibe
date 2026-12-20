import { useState, useRef, useCallback, useEffect, lazy, Suspense } from 'react'
import TextareaAutosize from 'react-textarea-autosize'
import { Send, Smile, Image, X, Code2 } from 'lucide-react'
import { useSocketStore } from '../../store/socketStore'
import { useThemeStore } from '../../store/themeStore'
import api from '../../services/api'
import toast from 'react-hot-toast'

const EmojiPicker = lazy(() => import('emoji-picker-react'))

export default function MessageInput({
  onSend,
  conversationType,
  conversationId,
  placeholder,
}) {
  const [text, setText] = useState('')
  const [imagePreview, setImagePreview] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [sending, setSending] = useState(false)
  const [showEmoji, setShowEmoji] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const { socket } = useSocketStore()
  const { theme } = useThemeStore()
  const fileRef = useRef()
  const emojiRef = useRef()
  const typingTimeoutRef = useRef(null)
  const isTypingRef = useRef(false)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) {
        setShowEmoji(false)
      }
    }
    if (showEmoji) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showEmoji])

  const emitTyping = useCallback(() => {
    if (!socket) return

    if (!isTypingRef.current) {
      isTypingRef.current = true
      if (conversationType === 'dm') {
        socket.emit('typing:start', { receiverId: conversationId })
      } else {
        socket.emit('channel:typing:start', { channelId: conversationId })
      }
    }

    clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false
      if (conversationType === 'dm') {
        socket.emit('typing:stop', { receiverId: conversationId })
      } else {
        socket.emit('channel:typing:stop', { channelId: conversationId })
      }
    }, 1500)
  }, [socket, conversationType, conversationId])

  const stopTyping = useCallback(() => {
    clearTimeout(typingTimeoutRef.current)
    if (isTypingRef.current && socket) {
      isTypingRef.current = false
      if (conversationType === 'dm') {
        socket.emit('typing:stop', { receiverId: conversationId })
      } else {
        socket.emit('channel:typing:stop', { channelId: conversationId })
      }
    }
  }, [socket, conversationType, conversationId])

  useEffect(() => {
    return () => {
      stopTyping()
    }
  }, [conversationId, stopTyping])

  const attachFile = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Only image files are supported')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB')
      return
    }
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleImageSelect = (e) => {
    attachFile(e.target.files?.[0])
    e.target.value = ''
  }

  const handlePaste = (e) => {
    const item = Array.from(e.clipboardData?.items || []).find((i) =>
      i.type.startsWith('image/')
    )
    if (item) {
      e.preventDefault()
      attachFile(item.getAsFile())
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer?.files?.[0]
    if (file) attachFile(file)
  }

  const handleSend = async () => {
    if ((!text.trim() && !imageFile) || sending) return
    stopTyping()
    setSending(true)
    setShowEmoji(false)

    try {
      let imageUrl = null

      if (imageFile) {
        setUploading(true)
        const formData = new FormData()
        formData.append('image', imageFile)
        const { data } = await api.post('/upload/image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        imageUrl = data.url
        setUploading(false)
      }

      await onSend(text.trim() || null, imageUrl)
      setText('')
      setImagePreview(null)
      setImageFile(null)
    } catch {
      toast.error('Failed to send message')
    } finally {
      setSending(false)
      setUploading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const canSend = Boolean(text.trim() || imageFile)

  return (
    <div
      className="flex-shrink-0 px-4 sm:px-6 pb-4 pt-2 bg-surface border-t border-theme relative"
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      {showEmoji && (
        <div ref={emojiRef} className="absolute bottom-20 right-6 z-40 shadow-elevated">
          <Suspense
            fallback={
              <div className="card-surface rounded-xl p-4 text-xs text-muted">
                Loading emojis...
              </div>
            }
          >
            <EmojiPicker
              theme={theme === 'dark' ? 'dark' : 'light'}
              lazyLoadEmojis
              width={320}
              height={380}
              onEmojiClick={(emojiData) => {
                setText((prev) => prev + emojiData.emoji)
                emitTyping()
              }}
            />
          </Suspense>
        </div>
      )}

      {imagePreview && (
        <div className="mb-2.5 relative inline-block">
          <img
            src={imagePreview}
            alt="Preview"
            className="max-h-28 rounded-xl border border-theme shadow-card"
          />
          <button
            onClick={() => {
              setImagePreview(null)
              setImageFile(null)
            }}
            className="absolute -top-2 -right-2 p-1 rounded-full bg-red-500 text-white shadow hover:bg-red-600 transition-colors"
          >
            <X size={12} />
          </button>
        </div>
      )}

      <div
        className={`flex items-end gap-2 rounded-2xl px-3 py-2 border transition-colors ${
          isDragging
            ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
            : 'bg-alt border-theme focus-within:border-[var(--primary)] focus-within:bg-surface'
        }`}
      >
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Attach image"
          className="p-2 text-muted hover:text-[var(--primary)] transition-colors flex-shrink-0 rounded-xl hover:bg-surface"
        >
          <Image size={18} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageSelect}
        />

        <TextareaAutosize
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            emitTyping()
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={isDragging ? 'Drop image to attach...' : placeholder}
          maxRows={6}
          className="flex-1 bg-transparent resize-none text-sm text-main placeholder:text-subtle focus:outline-none py-1.5 leading-relaxed"
        />

        <button
          type="button"
          onClick={() => {
            setText((prev) =>
              prev.trim()
                ? `${prev}\n\`\`\`js\n\n\`\`\``
                : '```js\n// paste or write code here\n```'
            )
            emitTyping()
          }}
          title="Insert code snippet"
          className="p-2 text-muted hover:text-[var(--primary)] transition-colors flex-shrink-0 rounded-xl hover:bg-surface cursor-pointer"
        >
          <Code2 size={18} />
        </button>

        <button
          type="button"
          onClick={() => setShowEmoji((p) => !p)}
          title="Emoji"
          className={`p-2 transition-colors flex-shrink-0 rounded-xl hover:bg-surface ${
            showEmoji ? 'text-[var(--primary)]' : 'text-muted hover:text-[var(--primary)]'
          }`}
        >
          <Smile size={18} />
        </button>

        <button
          type="button"
          onClick={handleSend}
          disabled={!canSend || sending}
          className={`flex-shrink-0 p-2.5 rounded-xl transition-all ${
            canSend
              ? 'btn-indigo cursor-pointer'
              : 'text-subtle cursor-not-allowed'
          }`}
        >
          {uploading || sending ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Send size={15} />
          )}
        </button>
      </div>
    </div>
  )
}
