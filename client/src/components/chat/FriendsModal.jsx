import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Users, UserPlus, Check, Trash2, MessageCircle, Search, Clock } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'
import Avatar from '../ui/Avatar'
import OnlineDot from '../ui/OnlineDot'
import { useSocketStore } from '../../store/socketStore'
import { useChatStore } from '../../store/chatStore'
import toast from 'react-hot-toast'

export default function FriendsModal({ onClose, initialTab = 'friends' }) {
  const [tab, setTab] = useState(initialTab)
  const [search, setSearch] = useState('')
  const queryClient = useQueryClient()
  const { isUserOnline } = useSocketStore()
  const { setActiveConversation } = useChatStore()

  const { data: friendsData } = useQuery({
    queryKey: ['friends'],
    queryFn: () => api.get('/friends').then((r) => r.data),
  })

  const { data: requestsData } = useQuery({
    queryKey: ['friend-requests'],
    queryFn: () => api.get('/friends/requests').then((r) => r.data),
  })

  const { data: usersData } = useQuery({
    queryKey: ['users-discover', search],
    queryFn: () => api.get(`/users?q=${encodeURIComponent(search)}&limit=30`).then((r) => r.data),
    enabled: tab === 'find',
  })

  const friends = friendsData?.friends || []
  const incoming = requestsData?.requests || []
  const outgoing = requestsData?.outgoing || []

  const friendIds = new Set(friends.map((f) => f.user.id))
  const outgoingIds = new Set(outgoing.map((r) => r.receiverId))
  const incomingByUserId = new Map(incoming.map((r) => [r.initiatorId, r.id]))

  const refreshFriends = () => {
    queryClient.invalidateQueries({ queryKey: ['friends'] })
    queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
  }

  const handleSendRequest = async (userId) => {
    try {
      await api.post(`/friends/${userId}`)
      toast.success('Friend request sent')
      refreshFriends()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not send request')
    }
  }

  const handleAccept = async (friendshipId) => {
    try {
      await api.patch(`/friends/${friendshipId}/accept`)
      toast.success('Friend added!')
      refreshFriends()
    } catch {
      toast.error('Failed to accept request')
    }
  }

  const handleDecline = async (friendshipId) => {
    try {
      await api.delete(`/friends/requests/${friendshipId}`)
      toast.success('Request removed')
      refreshFriends()
    } catch {
      toast.error('Failed to remove request')
    }
  }

  const handleRemoveFriend = async (userId) => {
    try {
      await api.delete(`/friends/${userId}`)
      toast.success('Friend removed')
      refreshFriends()
    } catch {
      toast.error('Failed to remove friend')
    }
  }

  const openDM = (user) => {
    setActiveConversation({
      type: 'dm',
      id: user.id,
      name: user.displayName || user.username,
      avatarUrl: user.avatarUrl,
      partner: user,
    })
    onClose()
  }

  const tabs = [
    { id: 'friends', label: `Friends (${friends.length})` },
    { id: 'requests', label: 'Requests', badge: incoming.length },
    { id: 'find', label: 'Find People' },
  ]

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
                <Users size={15} />
              </div>
              <h2 className="font-display font-bold text-base">Friends & Requests</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex gap-1 p-1 rounded-xl bg-alt border border-theme mb-4">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                  tab === t.id
                    ? 'bg-surface text-main shadow-card'
                    : 'text-muted hover:text-main'
                }`}
              >
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[var(--primary)] text-white text-[10px] leading-tight">
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {tab === 'friends' && (
            <div className="max-h-80 overflow-y-auto scrollbar-hidden space-y-1">
              {friends.length === 0 ? (
                <div className="text-center py-10">
                  <Users size={26} className="mx-auto text-subtle mb-2" />
                  <p className="text-sm font-semibold">No friends yet</p>
                  <p className="text-xs text-muted mt-1 mb-4">Find people to connect with.</p>
                  <button
                    onClick={() => setTab('find')}
                    className="btn-indigo px-4 py-2 rounded-xl text-xs"
                  >
                    Find People
                  </button>
                </div>
              ) : (
                friends.map(({ user }) => {
                  const online = isUserOnline(user.id) || user.isOnline
                  return (
                    <div
                      key={user.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-alt transition-colors"
                    >
                      <div className="relative">
                        <Avatar src={user.avatarUrl} name={user.displayName || user.username} size={38} />
                        <OnlineDot online={online} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{user.displayName || user.username}</p>
                        <p className="text-xs text-muted truncate">
                          @{user.username} · {online ? 'Active now' : 'Offline'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openDM(user)}
                          title="Send message"
                          className="p-2 rounded-lg bg-alt border border-theme hover:border-theme-strong text-main transition-colors"
                        >
                          <MessageCircle size={14} />
                        </button>
                        <button
                          onClick={() => handleRemoveFriend(user.id)}
                          title="Remove friend"
                          className="p-2 rounded-lg hover:bg-red-500/10 text-muted hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}

          {tab === 'requests' && (
            <div className="max-h-80 overflow-y-auto scrollbar-hidden space-y-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle mb-2">
                  Incoming ({incoming.length})
                </p>
                {incoming.length === 0 ? (
                  <p className="text-xs text-muted py-4 text-center rounded-xl bg-alt border border-theme">
                    No pending incoming requests
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {incoming.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-alt border border-theme"
                      >
                        <Avatar
                          src={req.initiator.avatarUrl}
                          name={req.initiator.displayName || req.initiator.username}
                          size={36}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {req.initiator.displayName || req.initiator.username}
                          </p>
                          <p className="text-xs text-muted truncate">@{req.initiator.username}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleAccept(req.id)}
                            className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 transition-colors"
                            title="Accept"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={() => handleDecline(req.id)}
                            className="p-1.5 rounded-lg bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-500/25 transition-colors"
                            title="Decline"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {outgoing.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle mb-2">
                    Sent ({outgoing.length})
                  </p>
                  <div className="space-y-1.5">
                    {outgoing.map((req) => (
                      <div
                        key={req.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-alt border border-theme"
                      >
                        <Avatar
                          src={req.receiver.avatarUrl}
                          name={req.receiver.displayName || req.receiver.username}
                          size={34}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {req.receiver.displayName || req.receiver.username}
                          </p>
                          <p className="text-[11px] text-muted flex items-center gap-1">
                            <Clock size={10} /> Pending
                          </p>
                        </div>
                        <button
                          onClick={() => handleDecline(req.id)}
                          className="text-xs text-muted hover:text-red-500 px-2 py-1 rounded-lg hover:bg-surface transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'find' && (
            <div>
              <div className="relative mb-3">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or @username..."
                  autoFocus
                  className="w-full pl-9 pr-4 py-2.5 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-sm text-main focus:outline-none transition-all placeholder:text-subtle"
                />
              </div>

              <div className="max-h-72 overflow-y-auto scrollbar-hidden space-y-1">
                {(usersData?.users || []).map((u) => {
                  const isFriend = friendIds.has(u.id)
                  const isSent = outgoingIds.has(u.id)
                  const incomingId = incomingByUserId.get(u.id)
                  const online = isUserOnline(u.id) || u.isOnline

                  return (
                    <div
                      key={u.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-alt transition-colors"
                    >
                      <div className="relative">
                        <Avatar src={u.avatarUrl} name={u.displayName || u.username} size={36} />
                        <OnlineDot online={online} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{u.displayName || u.username}</p>
                        <p className="text-xs text-muted truncate">@{u.username}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isFriend ? (
                          <button
                            onClick={() => openDM(u)}
                            className="px-2.5 py-1.5 rounded-lg bg-surface border border-theme text-xs font-medium text-main"
                          >
                            Message
                          </button>
                        ) : incomingId ? (
                          <button
                            onClick={() => handleAccept(incomingId)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold"
                          >
                            Accept
                          </button>
                        ) : isSent ? (
                          <span className="px-2.5 py-1.5 rounded-lg bg-alt text-muted text-xs">
                            Sent
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSendRequest(u.id)}
                            className="btn-indigo flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs"
                          >
                            <UserPlus size={12} /> Add
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
