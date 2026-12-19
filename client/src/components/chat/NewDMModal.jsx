import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, MessageCircle } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import api from '../../services/api'
import Avatar from '../ui/Avatar'
import OnlineDot from '../ui/OnlineDot'
import { useSocketStore } from '../../store/socketStore'
import { useChatStore } from '../../store/chatStore'

export default function NewDMModal({ onClose }) {
  const [q, setQ] = useState('')
  const { isUserOnline } = useSocketStore()
  const { setActiveConversation } = useChatStore()

  const { data } = useQuery({
    queryKey: ['users-search', q],
    queryFn: () => api.get(`/users?q=${encodeURIComponent(q)}&limit=20`).then((r) => r.data),
  })

  const startDM = (user) => {
    setActiveConversation({
      type: 'dm',
      id: user.id,
      name: user.displayName || user.username,
      avatarUrl: user.avatarUrl,
      partner: user,
    })
    onClose()
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          className="card-surface rounded-2xl p-5 w-full max-w-sm shadow-elevated"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base">New Direct Message</h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search people by name or username..."
              autoFocus
              className="w-full pl-9 pr-4 py-2.5 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-sm text-main focus:outline-none transition-all placeholder:text-subtle"
            />
          </div>

          <div className="max-h-64 overflow-y-auto scrollbar-hidden space-y-1">
            {(data?.users || []).map((user) => (
              <button
                key={user.id}
                onClick={() => startDM(user)}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-alt transition-colors text-left"
              >
                <div className="relative">
                  <Avatar src={user.avatarUrl} name={user.displayName || user.username} size={36} />
                  <OnlineDot online={isUserOnline(user.id) || user.isOnline} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{user.displayName || user.username}</p>
                  <p className="text-xs text-muted truncate">@{user.username}</p>
                </div>
                <MessageCircle size={15} className="text-subtle" />
              </button>
            ))}
            {data?.users?.length === 0 && (
              <p className="text-center text-xs text-muted py-6">No users found</p>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
