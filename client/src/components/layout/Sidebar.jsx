import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatDistanceToNowStrict } from 'date-fns'
import {
  Hash,
  Users,
  Settings,
  LogOut,
  Plus,
  Search,
  Compass,
  X,
  Check,
  UserPlus,
  MessageCircle,
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useSocketStore } from '../../store/socketStore'
import { useChatStore } from '../../store/chatStore'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'
import Avatar from '../ui/Avatar'
import OnlineDot from '../ui/OnlineDot'
import BrandLogo from '../ui/BrandLogo'
import ThemeToggle from '../ui/ThemeToggle'
import toast from 'react-hot-toast'
import CreateChannelModal from '../chat/CreateChannelModal'
import NewDMModal from '../chat/NewDMModal'
import FriendsModal from '../chat/FriendsModal'
import DiscoverChannelsModal from '../chat/DiscoverChannelsModal'

function shortTime(date) {
  if (!date) return ''
  try {
    return formatDistanceToNowStrict(new Date(date), { addSuffix: false })
      .replace(' seconds', 's')
      .replace(' second', 's')
      .replace(' minutes', 'm')
      .replace(' minute', 'm')
      .replace(' hours', 'h')
      .replace(' hour', 'h')
      .replace(' days', 'd')
      .replace(' day', 'd')
  } catch {
    return ''
  }
}

export default function Sidebar({ onProfileClick, onOpenQuickSwitcher }) {
  const { user, logout } = useAuthStore()
  const { connected, isUserOnline } = useSocketStore()
  const {
    setActiveConversation,
    activeConversation,
    unreadCounts,
    mobileSidebarOpen,
    setMobileSidebarOpen,
  } = useChatStore()
  const queryClient = useQueryClient()

  const [tab, setTab] = useState('chats') // 'chats' | 'channels' | 'people'
  const [filterQuery, setFilterQuery] = useState('')
  const [showCreateChannel, setShowCreateChannel] = useState(false)
  const [showDiscoverChannels, setShowDiscoverChannels] = useState(false)
  const [showNewDM, setShowNewDM] = useState(false)
  const [showFriends, setShowFriends] = useState(false)

  const { data: channelsData, refetch: refetchChannels } = useQuery({
    queryKey: ['channels'],
    queryFn: () => api.get('/channels').then((r) => r.data),
  })

  const { data: conversationsData } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => api.get('/users/me/conversations').then((r) => r.data),
    refetchInterval: 15000,
  })

  const { data: friendsData } = useQuery({
    queryKey: ['friends'],
    queryFn: () => api.get('/friends').then((r) => r.data),
  })

  const { data: requestsData } = useQuery({
    queryKey: ['friend-requests'],
    queryFn: () => api.get('/friends/requests').then((r) => r.data),
    refetchInterval: 20000,
  })

  const pendingRequests = requestsData?.requests || []
  const friends = friendsData?.friends || []

  const handleLogout = async () => {
    await logout()
    toast.success('Signed out')
  }

  const handleAcceptRequest = async (friendshipId) => {
    try {
      await api.patch(`/friends/${friendshipId}/accept`)
      toast.success('Friend added!')
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
    } catch {
      toast.error('Failed to accept request')
    }
  }

  const handleDeclineRequest = async (friendshipId) => {
    try {
      await api.delete(`/friends/requests/${friendshipId}`)
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
    } catch {
      toast.error('Failed to decline request')
    }
  }

  const isActive = (type, id) =>
    activeConversation?.type === type && activeConversation?.id === id

  const q = filterQuery.trim().toLowerCase()
  const filteredChannels = (channelsData?.channels || []).filter(
    (ch) => !q || ch.name.toLowerCase().includes(q)
  )
  const filteredConversations = (conversationsData?.conversations || []).filter(
    ({ partner }) =>
      !q ||
      partner.username.toLowerCase().includes(q) ||
      (partner.displayName || '').toLowerCase().includes(q)
  )
  const filteredFriends = friends.filter(
    ({ user: f }) =>
      !q ||
      f.username.toLowerCase().includes(q) ||
      (f.displayName || '').toLowerCase().includes(q)
  )

  const sidebarBody = (
    <div className="w-[300px] flex-shrink-0 bg-surface border-r border-theme flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-theme flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={30} />
          <div>
            <h1 className="font-display font-bold text-sm leading-tight">Relay</h1>
            <p className="text-[11px] flex items-center gap-1.5 text-muted">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  connected ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              {connected ? 'Live' : 'Connecting...'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden p-2 rounded-lg hover:bg-alt text-muted hover:text-main"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Search + 3 Tabs */}
      <div className="p-3 space-y-2.5 border-b border-theme">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full pl-9 pr-12 py-2 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-xs text-main placeholder:text-subtle focus:outline-none transition-all"
          />
          <button
            type="button"
            onClick={onOpenQuickSwitcher}
            title="Quick Jump (Ctrl+K)"
            className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md bg-surface border border-theme text-[10px] text-muted hover:text-main mono"
          >
            ⌘K
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-alt border border-theme">
          {[
            { id: 'chats', label: 'Chats' },
            { id: 'channels', label: 'Channels' },
            { id: 'people', label: 'People', badge: pendingRequests.length },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                tab === item.id
                  ? 'bg-surface text-main shadow-card'
                  : 'text-muted hover:text-main'
              }`}
            >
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[var(--primary)] text-white text-[10px] leading-tight">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto scrollbar-hidden p-2.5 space-y-4">
        {tab === 'chats' && (
          <>
            {/* Direct Messages */}
            <div>
              <div className="flex items-center justify-between px-2 mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
                  Direct Messages
                </span>
                <button
                  onClick={() => setShowNewDM(true)}
                  title="New direct message"
                  className="p-1 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="space-y-1">
                {filteredConversations.map((conv) => {
                  const { partner, lastMessage, unreadCount: serverUnread } = conv
                  const localUnread = unreadCounts[`dm:${partner.id}`] || 0
                  const unread =
                    localUnread || (isActive('dm', partner.id) ? 0 : serverUnread || 0)
                  const online = isUserOnline(partner.id) || partner.isOnline
                  const active = isActive('dm', partner.id)

                  return (
                    <button
                      key={partner.id}
                      onClick={() =>
                        setActiveConversation({
                          type: 'dm',
                          id: partner.id,
                          name: partner.displayName || partner.username,
                          avatarUrl: partner.avatarUrl,
                          partner,
                        })
                      }
                      className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[var(--primary-soft)] border border-[var(--primary)]/20'
                          : 'hover:bg-alt border border-transparent'
                      }`}
                    >
                      <div className="relative flex-shrink-0">
                        <Avatar
                          src={partner.avatarUrl}
                          name={partner.displayName || partner.username}
                          size={38}
                        />
                        <OnlineDot online={online} size="sm" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-sm font-semibold truncate ${
                              active ? 'text-[var(--primary-text)]' : 'text-main'
                            }`}
                          >
                            {partner.displayName || partner.username}
                          </span>
                          {lastMessage?.createdAt && (
                            <span className="text-[11px] text-subtle flex-shrink-0">
                              {shortTime(lastMessage.createdAt)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted truncate mt-0.5">
                          {lastMessage?.content ||
                            (lastMessage?.imageUrl ? 'Shared an image' : `@${partner.username}`)}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="text-[10px] font-bold bg-[var(--primary)] text-white px-1.5 py-0.5 rounded-full">
                          {unread > 9 ? '9+' : unread}
                        </span>
                      )}
                    </button>
                  )
                })}
                {filteredConversations.length === 0 && (
                  <button
                    onClick={() => setShowNewDM(true)}
                    className="w-full text-center text-xs text-muted hover:text-main py-4 rounded-xl bg-alt/60 border border-dashed border-theme transition-colors"
                  >
                    + Start a direct conversation
                  </button>
                )}
              </div>
            </div>

            {/* Active Channels */}
            <div>
              <div className="flex items-center justify-between px-2 mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
                  Channels
                </span>
                <button
                  onClick={() => setShowCreateChannel(true)}
                  title="Create channel"
                  className="p-1 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div className="space-y-1">
                {filteredChannels.map((ch) => {
                  const unread = unreadCounts[`channel:${ch.id}`] || 0
                  const active = isActive('channel', ch.id)
                  const lastMsg = ch.messages?.[0]
                  return (
                    <button
                      key={ch.id}
                      onClick={() =>
                        setActiveConversation({
                          type: 'channel',
                          id: ch.id,
                          name: ch.name,
                          description: ch.description,
                        })
                      }
                      className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[var(--primary-soft)] border border-[var(--primary)]/20'
                          : 'hover:bg-alt border border-transparent'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          active
                            ? 'bg-[var(--primary)] text-white'
                            : 'bg-alt border border-theme text-muted'
                        }`}
                      >
                        <Hash size={15} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-sm font-semibold truncate ${
                              active ? 'text-[var(--primary-text)]' : 'text-main'
                            }`}
                          >
                            {ch.name}
                          </span>
                          {lastMsg?.createdAt && (
                            <span className="text-[11px] text-subtle flex-shrink-0">
                              {shortTime(lastMsg.createdAt)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted truncate mt-0.5">
                          {lastMsg
                            ? `${lastMsg.sender?.displayName || lastMsg.sender?.username}: ${
                                lastMsg.content || 'Sent an image'
                              }`
                            : ch.description || 'Public channel'}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="text-[10px] font-bold bg-[var(--primary)] text-white px-1.5 py-0.5 rounded-full">
                          {unread > 9 ? '9+' : unread}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'channels' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setShowCreateChannel(true)}
                className="btn-indigo py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} /> Create
              </button>
              <button
                onClick={() => setShowDiscoverChannels(true)}
                className="py-2 px-3 rounded-xl bg-alt border border-theme hover:border-theme-strong text-xs font-semibold text-main flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Compass size={14} /> Explore
              </button>
            </div>

            <div className="space-y-1">
              {filteredChannels.map((ch) => {
                const active = isActive('channel', ch.id)
                return (
                  <button
                    key={ch.id}
                    onClick={() =>
                      setActiveConversation({
                        type: 'channel',
                        id: ch.id,
                        name: ch.name,
                        description: ch.description,
                      })
                    }
                    className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--primary-soft)] border border-[var(--primary)]/20'
                        : 'hover:bg-alt border border-transparent'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        active
                          ? 'bg-[var(--primary)] text-white'
                          : 'bg-alt border border-theme text-muted'
                      }`}
                    >
                      <Hash size={15} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{ch.name}</p>
                      <p className="text-xs text-muted truncate">
                        {ch._count?.members || 0} members · {ch.description || 'Channel'}
                      </p>
                    </div>
                  </button>
                )
              })}
              {filteredChannels.length === 0 && (
                <p className="text-center text-xs text-muted py-6">No joined channels</p>
              )}
            </div>
          </div>
        )}

        {tab === 'people' && (
          <div className="space-y-4">
            <button
              onClick={() => setShowFriends(true)}
              className="w-full py-2 px-3 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus size={14} /> Find People & Manage Connections
            </button>

            {pendingRequests.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle px-1 mb-2">
                  Friend Requests ({pendingRequests.length})
                </p>
                <div className="space-y-1.5">
                  {pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-alt border border-theme"
                    >
                      <Avatar
                        src={req.initiator.avatarUrl}
                        name={req.initiator.displayName || req.initiator.username}
                        size={34}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {req.initiator.displayName || req.initiator.username}
                        </p>
                        <p className="text-[11px] text-muted truncate">@{req.initiator.username}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleAcceptRequest(req.id)}
                          className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25"
                          title="Accept"
                        >
                          <Check size={13} />
                        </button>
                        <button
                          onClick={() => handleDeclineRequest(req.id)}
                          className="p-1.5 rounded-lg bg-red-500/15 text-red-500 hover:bg-red-500/25"
                          title="Decline"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle px-1 mb-2">
                Friends ({filteredFriends.length})
              </p>
              <div className="space-y-1">
                {filteredFriends.map(({ user: f }) => {
                  const online = isUserOnline(f.id) || f.isOnline
                  return (
                    <button
                      key={f.id}
                      onClick={() =>
                        setActiveConversation({
                          type: 'dm',
                          id: f.id,
                          name: f.displayName || f.username,
                          avatarUrl: f.avatarUrl,
                          partner: f,
                        })
                      }
                      className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-alt transition-colors text-left cursor-pointer"
                    >
                      <div className="relative">
                        <Avatar src={f.avatarUrl} name={f.displayName || f.username} size={34} />
                        <OnlineDot online={online} size="sm" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate">{f.displayName || f.username}</p>
                        <p className="text-[11px] text-muted truncate">
                          {online ? 'Active now' : `@${f.username}`}
                        </p>
                      </div>
                      <MessageCircle size={14} className="text-subtle" />
                    </button>
                  )
                })}
                {filteredFriends.length === 0 && (
                  <p className="text-center text-xs text-muted py-4">No friends added yet</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* User profile strip */}
      <div className="p-3 border-t border-theme bg-alt/40">
        <div className="flex items-center gap-2.5">
          <button onClick={onProfileClick} className="relative flex-shrink-0 cursor-pointer">
            <Avatar src={user?.avatarUrl} name={user?.displayName || user?.username} size={36} />
            <OnlineDot online size="sm" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">{user?.displayName || user?.username}</p>
            <p className="text-[11px] text-muted truncate">@{user?.username}</p>
          </div>
          <div className="flex gap-1">
            <button
              onClick={onProfileClick}
              title="Edit profile"
              className="p-2 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
            >
              <Settings size={15} />
            </button>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="p-2 rounded-lg hover:bg-red-500/10 text-muted hover:text-red-500 transition-colors"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="hidden md:flex h-full">{sidebarBody}</div>

      <AnimatePresence>
        {mobileSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 md:hidden flex bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          >
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full"
            >
              {sidebarBody}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {showCreateChannel && (
        <CreateChannelModal
          onClose={() => setShowCreateChannel(false)}
          onCreated={() => {
            refetchChannels()
            setShowCreateChannel(false)
          }}
        />
      )}
      {showNewDM && <NewDMModal onClose={() => setShowNewDM(false)} />}
      {showFriends && <FriendsModal onClose={() => setShowFriends(false)} />}
      {showDiscoverChannels && (
        <DiscoverChannelsModal onClose={() => setShowDiscoverChannels(false)} />
      )}
    </>
  )
}
