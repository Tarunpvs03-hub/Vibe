import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Hash, CornerDownLeft } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import { useChatStore } from '../../store/chatStore'
import { useSocketStore } from '../../store/socketStore'
import Avatar from '../ui/Avatar'
import OnlineDot from '../ui/OnlineDot'

export default function QuickSwitcherModal({ onClose }) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const { setActiveConversation } = useChatStore()
  const { isUserOnline } = useSocketStore()

  const { data: channelsData } = useQuery({
    queryKey: ['channels'],
    queryFn: () => api.get('/channels').then((r) => r.data),
  })

  const { data: usersData } = useQuery({
    queryKey: ['users-all'],
    queryFn: () => api.get('/users?limit=50').then((r) => r.data),
  })

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    const channelItems = (channelsData?.channels || [])
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .map((c) => ({
        kind: 'channel',
        id: c.id,
        label: c.name,
        sub: c.description || 'Channel',
        raw: c,
      }))

    const userItems = (usersData?.users || [])
      .filter(
        (u) =>
          !q ||
          u.username.toLowerCase().includes(q) ||
          (u.displayName || '').toLowerCase().includes(q)
      )
      .map((u) => ({
        kind: 'dm',
        id: u.id,
        label: u.displayName || u.username,
        sub: `@${u.username}`,
        raw: u,
      }))

    return [...channelItems, ...userItems].slice(0, 12)
  }, [channelsData, usersData, query])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const selectItem = (item) => {
    if (!item) return
    if (item.kind === 'channel') {
      setActiveConversation({
        type: 'channel',
        id: item.id,
        name: item.raw.name,
        description: item.raw.description,
      })
    } else {
      setActiveConversation({
        type: 'dm',
        id: item.id,
        name: item.raw.displayName || item.raw.username,
        avatarUrl: item.raw.avatarUrl,
        partner: item.raw,
      })
    }
    onClose()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0))
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      e.preventDefault()
      selectItem(items[selectedIndex])
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.96, opacity: 0, y: -8 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0 }}
          className="card-surface rounded-2xl w-full max-w-lg shadow-elevated overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-theme">
            <Search size={16} className="text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Jump to a channel or person..."
              autoFocus
              className="flex-1 bg-transparent text-sm text-main placeholder:text-subtle focus:outline-none"
            />
            <kbd className="px-2 py-0.5 text-[10px] rounded bg-alt border border-theme text-muted mono">
              ESC
            </kbd>
          </div>

          <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
            {items.length === 0 ? (
              <p className="text-center text-xs text-muted py-8">No matching channels or users</p>
            ) : (
              items.map((item, idx) => {
                const active = idx === selectedIndex
                return (
                  <button
                    key={`${item.kind}:${item.id}`}
                    onClick={() => selectItem(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                      active ? 'bg-alt text-main' : 'text-muted hover:bg-alt/60'
                    }`}
                  >
                    {item.kind === 'channel' ? (
                      <div className="w-8 h-8 rounded-lg bg-[var(--primary-soft)] text-[var(--primary-text)] flex items-center justify-center">
                        <Hash size={14} />
                      </div>
                    ) : (
                      <div className="relative">
                        <Avatar src={item.raw.avatarUrl} name={item.label} size={32} />
                        <OnlineDot online={isUserOnline(item.id)} size="sm" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{item.label}</p>
                      <p className="text-xs text-muted truncate">{item.sub}</p>
                    </div>
                    {active && <CornerDownLeft size={14} className="text-[var(--primary)]" />}
                  </button>
                )
              })
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
