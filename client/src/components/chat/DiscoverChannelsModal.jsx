import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Compass, Search, Hash, Users, Check } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'
import { useChatStore } from '../../store/chatStore'
import { useSocketStore } from '../../store/socketStore'
import toast from 'react-hot-toast'

export default function DiscoverChannelsModal({ onClose }) {
  const [q, setQ] = useState('')
  const queryClient = useQueryClient()
  const { setActiveConversation } = useChatStore()
  const { socket } = useSocketStore()

  const { data, isLoading } = useQuery({
    queryKey: ['discover-channels', q],
    queryFn: () => api.get(`/channels/discover?q=${encodeURIComponent(q)}`).then((r) => r.data),
  })

  const handleJoinOrOpen = async (channel) => {
    try {
      if (!channel.isMember) {
        await api.post(`/channels/${channel.id}/join`)
        if (socket) socket.emit('channel:join', { channelId: channel.id })
        queryClient.invalidateQueries({ queryKey: ['channels'] })
        queryClient.invalidateQueries({ queryKey: ['discover-channels'] })
        toast.success(`Joined #${channel.name}`)
      }
      setActiveConversation({
        type: 'channel',
        id: channel.id,
        name: channel.name,
        description: channel.description,
      })
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not join channel')
    }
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
          initial={{ scale: 0.96, opacity: 0, y: 8 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0 }}
          className="card-surface rounded-2xl p-5 w-full max-w-md shadow-elevated"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)] flex items-center justify-center">
                <Compass size={15} />
              </div>
              <h2 className="font-display font-bold text-base">Browse Public Channels</h2>
            </div>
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
              placeholder="Search public channels..."
              autoFocus
              className="w-full pl-9 pr-4 py-2.5 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-sm text-main focus:outline-none transition-all placeholder:text-subtle"
            />
          </div>

          <div className="max-h-80 overflow-y-auto scrollbar-hidden space-y-2">
            {isLoading ? (
              <p className="text-center text-xs text-muted py-8">Loading channels...</p>
            ) : (data?.channels || []).length === 0 ? (
              <p className="text-center text-xs text-muted py-8">No public channels found</p>
            ) : (
              (data?.channels || []).map((ch) => (
                <div
                  key={ch.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-alt border border-theme hover:border-theme-strong transition-all"
                >
                  <div className="w-9 h-9 rounded-xl bg-surface border border-theme flex items-center justify-center flex-shrink-0">
                    <Hash size={15} className="text-[var(--primary)]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">#{ch.name}</p>
                    <p className="text-xs text-muted truncate">
                      {ch.description || 'Public channel'}
                    </p>
                    <p className="text-[11px] text-subtle flex items-center gap-1 mt-0.5">
                      <Users size={11} /> {ch._count?.members || 0} members
                    </p>
                  </div>
                  <button
                    onClick={() => handleJoinOrOpen(ch)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer ${
                      ch.isMember
                        ? 'bg-surface border border-theme text-main hover:bg-page'
                        : 'btn-indigo'
                    }`}
                  >
                    {ch.isMember ? (
                      <>
                        <Check size={12} /> Open
                      </>
                    ) : (
                      'Join'
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
