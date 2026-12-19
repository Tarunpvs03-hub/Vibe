import { motion } from 'framer-motion'
import { X, Hash, Users, Shield, LogOut, UserPlus, Image as ImageIcon } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'
import Avatar from '../ui/Avatar'
import OnlineDot from '../ui/OnlineDot'
import { useSocketStore } from '../../store/socketStore'
import { useChatStore } from '../../store/chatStore'
import toast from 'react-hot-toast'

export default function InfoDrawer({ conversation, messages = [], onClose, onImageClick }) {
  const { type, id, name, description, partner } = conversation
  const { isUserOnline } = useSocketStore()
  const { setActiveConversation } = useChatStore()
  const queryClient = useQueryClient()

  const { data: membersData } = useQuery({
    queryKey: ['channel-members', id],
    queryFn: () => api.get(`/channels/${id}/members`).then((r) => r.data),
    enabled: type === 'channel',
  })

  const { data: profileData } = useQuery({
    queryKey: ['user-profile', id],
    queryFn: () => api.get(`/users/${id}`).then((r) => r.data),
    enabled: type === 'dm',
  })

  const handleLeaveChannel = async () => {
    try {
      await api.delete(`/channels/${id}/leave`)
      toast.success(`Left #${name}`)
      queryClient.invalidateQueries({ queryKey: ['channels'] })
      setActiveConversation(null)
      onClose()
    } catch {
      toast.error('Failed to leave channel')
    }
  }

  const handleAddFriend = async () => {
    try {
      await api.post(`/friends/${id}`)
      toast.success('Friend request sent')
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
    } catch (err) {
      toast.error(err.response?.data?.error || 'Request already exists')
    }
  }

  const sharedImages = messages.filter((m) => m.imageUrl && !m.deletedAt)
  const dmUser = profileData?.user || partner
  const dmOnline = type === 'dm' ? isUserOnline(id) || dmUser?.isOnline : false

  return (
    <motion.aside
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 296, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      className="h-full border-l border-theme bg-surface flex flex-col overflow-hidden flex-shrink-0"
    >
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-theme">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
          {type === 'channel' ? 'Channel Info' : 'Profile'}
        </h3>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hidden p-4 space-y-5">
        {type === 'channel' ? (
          <>
            <div className="rounded-xl bg-alt border border-theme p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <Hash size={15} className="text-[var(--primary)]" />
                <span className="font-semibold text-sm">{name}</span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                {description || 'No description set for this channel.'}
              </p>
            </div>

            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle flex items-center gap-1.5 mb-2">
                <Users size={12} /> Members ({membersData?.members?.length || 0})
              </span>
              <div className="space-y-1">
                {(membersData?.members || []).map(({ user, role }) => {
                  const online = isUserOnline(user.id) || user.isOnline
                  return (
                    <button
                      key={user.id}
                      onClick={() =>
                        setActiveConversation({
                          type: 'dm',
                          id: user.id,
                          name: user.displayName || user.username,
                          avatarUrl: user.avatarUrl,
                          partner: user,
                        })
                      }
                      className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-alt transition-colors text-left"
                    >
                      <div className="relative">
                        <Avatar src={user.avatarUrl} name={user.displayName || user.username} size={30} />
                        <OnlineDot online={online} size="sm" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate">{user.displayName || user.username}</p>
                        <p className="text-[11px] text-muted truncate">@{user.username}</p>
                      </div>
                      {role === 'OWNER' && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--primary-soft)] text-[var(--primary-text)] flex items-center gap-0.5">
                          <Shield size={9} /> Owner
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              onClick={handleLeaveChannel}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold transition-colors"
            >
              <LogOut size={13} /> Leave Channel
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center text-center rounded-xl bg-alt border border-theme p-5">
            <div className="relative mb-3">
              <Avatar src={dmUser?.avatarUrl} name={name} size={68} />
              <OnlineDot online={dmOnline} />
            </div>
            <h4 className="font-semibold text-sm">{dmUser?.displayName || name}</h4>
            <p className="text-xs text-muted">@{dmUser?.username}</p>
            <span
              className={`mt-2 text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
                dmOnline
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-surface border border-theme text-muted'
              }`}
            >
              {dmOnline ? 'Active now' : 'Offline'}
            </span>
            {dmUser?.bio && (
              <p className="text-xs text-muted mt-3 leading-relaxed">{dmUser.bio}</p>
            )}
            <button
              onClick={handleAddFriend}
              className="mt-4 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl btn-indigo text-xs"
            >
              <UserPlus size={13} /> Add Friend
            </button>
          </div>
        )}

        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle flex items-center gap-1.5 mb-2">
            <ImageIcon size={12} /> Shared Media ({sharedImages.length})
          </span>
          {sharedImages.length === 0 ? (
            <p className="text-xs text-muted rounded-xl bg-alt border border-theme p-3 text-center">
              No images shared yet
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {sharedImages.slice(-9).map((m) => (
                <button
                  key={m.id}
                  onClick={() => onImageClick?.(m.imageUrl)}
                  className="aspect-square rounded-lg overflow-hidden border border-theme hover:border-[var(--primary)] transition-colors"
                >
                  <img src={m.imageUrl} alt="Shared media" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.aside>
  )
}
