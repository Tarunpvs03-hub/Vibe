import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { NotebookPen, X, Send, Check, Loader2, Sparkles } from 'lucide-react'
import api from '../../services/api'
import { useAuthStore } from '../../store/authStore'
import { useSocketStore } from '../../store/socketStore'
import toast from 'react-hot-toast'

export default function RoomPadDrawer({ conversation, onClose, onShareToChat }) {
  const { type, id, name } = conversation
  const { user } = useAuthStore()
  const { socket } = useSocketStore()

  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [lastEditor, setLastEditor] = useState(null)
  const [liveEditor, setLiveEditor] = useState(null)

  const saveTimerRef = useRef(null)
  const typingClearRef = useRef(null)
  const lastSavedRef = useRef('')

  const expectedRoomKey =
    type === 'channel' ? `channel:${id}` : `dm:${[user.id, id].sort().join(':')}`

  useEffect(() => {
    let active = true
    setLoading(true)
    setLiveEditor(null)

    api
      .get(`/pad/${type}/${id}`)
      .then(({ data }) => {
        if (!active) return
        const initial = data.pad?.content || ''
        setContent(initial)
        lastSavedRef.current = initial
        setLastEditor(data.pad?.updatedByName || null)
      })
      .catch(() => {
        if (active) toast.error('Could not load Room Pad')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      clearTimeout(saveTimerRef.current)
    }
  }, [type, id])

  useEffect(() => {
    if (!socket) return

    const onPadUpdated = (payload) => {
      if (payload.roomKey !== expectedRoomKey) return
      if (payload.pad?.updatedById === user.id) return
      setContent(payload.pad?.content || '')
      lastSavedRef.current = payload.pad?.content || ''
      setLastEditor(payload.pad?.updatedByName || null)
    }

    const onPadTyping = (payload) => {
      const matches =
        (payload.type === 'channel' && type === 'channel' && payload.targetId === id) ||
        (payload.type === 'dm' && type === 'dm' && payload.targetId === id)
      if (!matches || payload.editorId === user.id) return
      setLiveEditor(payload.editorName)
      clearTimeout(typingClearRef.current)
      typingClearRef.current = setTimeout(() => setLiveEditor(null), 2000)
    }

    socket.on('pad:updated', onPadUpdated)
    socket.on('pad:typing', onPadTyping)

    return () => {
      socket.off('pad:updated', onPadUpdated)
      socket.off('pad:typing', onPadTyping)
      clearTimeout(typingClearRef.current)
    }
  }, [socket, type, id, expectedRoomKey, user.id])

  const persistPad = async (nextContent) => {
    if (nextContent === lastSavedRef.current) return
    setSaving(true)
    try {
      const { data } = await api.put(`/pad/${type}/${id}`, { content: nextContent })
      lastSavedRef.current = data.pad.content
      setLastEditor(data.pad.updatedByName)
    } catch {
      toast.error('Failed to sync Room Pad')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (e) => {
    const next = e.target.value
    setContent(next)

    if (socket) {
      socket.emit('pad:typing', { type, targetId: id })
    }

    clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      persistPad(next)
    }, 450)
  }

  const handleShareSnapshot = async () => {
    const trimmed = content.trim()
    if (!trimmed) {
      toast.error('Write something in the pad before sharing')
      return
    }
    const snippet = trimmed.length > 900 ? `${trimmed.slice(0, 900)}…` : trimmed
    await onShareToChat(`**📌 Live Pad Snapshot**\n\`\`\`md\n${snippet}\n\`\`\``, null)
    toast.success('Shared snapshot to chat')
  }

  return (
    <motion.aside
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 320, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="h-full border-l border-theme bg-surface flex flex-col overflow-hidden flex-shrink-0"
    >
      <div className="px-4 py-3.5 border-b border-theme flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[var(--primary-soft)] text-[var(--primary-text)] flex items-center justify-center flex-shrink-0">
            <NotebookPen size={14} />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-xs truncate">Live Room Pad</h3>
            <p className="text-[11px] text-muted truncate">
              {type === 'channel' ? `#${name}` : name}
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      <div className="px-4 py-2 border-b border-theme bg-alt/50 flex items-center justify-between text-[11px]">
        <span className="text-muted truncate">
          {liveEditor ? (
            <span className="text-[var(--primary)] font-medium">{liveEditor} is editing...</span>
          ) : lastEditor ? (
            `Last edited by ${lastEditor}`
          ) : (
            'Shared notes & sprint scratchpad'
          )}
        </span>
        <span className="inline-flex items-center gap-1 text-subtle flex-shrink-0 ml-2">
          {saving ? (
            <>
              <Loader2 size={11} className="animate-spin text-[var(--primary)]" />
              <span>Syncing</span>
            </>
          ) : (
            <>
              <Check size={11} className="text-emerald-500" />
              <span>Synced</span>
            </>
          )}
        </span>
      </div>

      <div className="flex-1 p-3 flex flex-col min-h-0">
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-xs text-muted">
            Loading room pad...
          </div>
        ) : (
          <textarea
            value={content}
            onChange={handleChange}
            onBlur={() => persistPad(content)}
            maxLength={15000}
            placeholder={`Write shared notes, links, or TODOs for ${
              type === 'channel' ? `#${name}` : name
            }...\n\nChanges sync live with everyone in this room.`}
            className="flex-1 w-full resize-none rounded-xl bg-alt border border-theme focus:border-[var(--primary)] focus:bg-page p-3 text-xs leading-relaxed text-main placeholder:text-subtle focus:outline-none mono transition-colors"
          />
        )}
      </div>

      <div className="p-3 border-t border-theme flex items-center justify-between gap-2 bg-surface">
        <span className="inline-flex items-center gap-1 text-[11px] text-subtle">
          <Sparkles size={11} className="text-[var(--primary)]" />
          Real-time sync
        </span>
        <button
          type="button"
          onClick={handleShareSnapshot}
          disabled={!content.trim()}
          className="btn-indigo px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <Send size={12} />
          <span>Share to Chat</span>
        </button>
      </div>
    </motion.aside>
  )
}
