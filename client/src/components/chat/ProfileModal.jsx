import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Camera, Save } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import api from '../../services/api'
import toast from 'react-hot-toast'
import Avatar from '../ui/Avatar'

export default function ProfileModal({ onClose }) {
  const { user, updateUser } = useAuthStore()
  const [form, setForm] = useState({
    displayName: user?.displayName || '',
    bio: user?.bio || '',
  })
  const [saving, setSaving] = useState(false)
  const [avatarLoading, setAvatarLoading] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const { data } = await api.patch('/users/me', form)
      updateUser(data.user)
      toast.success('Profile updated')
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) return toast.error('Image too large (max 5MB)')

    setAvatarLoading(true)
    try {
      const formData = new FormData()
      formData.append('avatar', file)
      const { data } = await api.post('/upload/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      await api.patch('/users/me', { avatarUrl: data.url })
      updateUser({ avatarUrl: data.url })
      toast.success('Avatar updated')
    } catch {
      toast.error('Failed to upload avatar')
    } finally {
      setAvatarLoading(false)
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
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          className="card-surface rounded-2xl p-6 w-full max-w-sm shadow-elevated"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-base">Edit Profile</h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-col items-center mb-5">
            <label className="relative cursor-pointer group">
              <Avatar src={user?.avatarUrl} name={user?.displayName || user?.username} size={74} />
              <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                {avatarLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Camera size={18} className="text-white" />
                )}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </label>
            <p className="text-xs text-muted mt-2">Click avatar to upload a photo</p>
          </div>

          <div className="mb-4 p-3 rounded-xl bg-alt border border-theme">
            <p className="text-[11px] font-semibold text-subtle">Username</p>
            <p className="text-sm font-medium">@{user?.username}</p>
            <p className="text-[11px] font-semibold text-subtle mt-2">Email</p>
            <p className="text-sm font-medium">{user?.email}</p>
          </div>

          <div className="space-y-3 mb-5">
            <div>
              <label className="block text-xs font-semibold text-main mb-1.5">Display Name</label>
              <input
                type="text"
                value={form.displayName}
                onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                maxLength={50}
                className="w-full px-3.5 py-2.5 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-sm text-main focus:outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-main mb-1.5">Bio</label>
              <textarea
                value={form.bio}
                onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                maxLength={200}
                rows={3}
                placeholder="Tell people about yourself..."
                className="w-full px-3.5 py-2.5 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-sm text-main resize-none focus:outline-none transition-all placeholder:text-subtle"
              />
              <p className="text-[11px] text-subtle text-right mt-1">{form.bio.length}/200</p>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-indigo w-full py-2.5 rounded-xl text-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save size={15} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
