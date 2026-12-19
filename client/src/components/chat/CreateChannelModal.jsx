import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Lock } from 'lucide-react'
import api from '../../services/api'
import toast from 'react-hot-toast'

export default function CreateChannelModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', isPrivate: false })
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    if (!form.name.trim()) return toast.error('Channel name is required')
    setLoading(true)
    try {
      await api.post('/channels', form)
      toast.success(`#${form.name.toLowerCase().replace(/\s+/g, '-')} created`)
      onCreated()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create channel')
    } finally {
      setLoading(false)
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
            <h2 className="font-display font-bold text-base">Create Channel</h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-alt text-muted hover:text-main transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="space-y-4 mb-5">
            <div>
              <label className="block text-xs font-semibold text-main mb-1.5">Channel Name</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle text-sm">#</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="engineering"
                  maxLength={50}
                  className="w-full pl-8 pr-4 py-2.5 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-sm text-main focus:outline-none transition-all placeholder:text-subtle"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-main mb-1.5">
                Description <span className="font-normal text-subtle">(optional)</span>
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="What is this channel about?"
                maxLength={200}
                className="w-full px-3.5 py-2.5 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-sm text-main focus:outline-none transition-all placeholder:text-subtle"
              />
            </div>

            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, isPrivate: !p.isPrivate }))}
              className="w-full flex items-center gap-3 p-3 rounded-xl bg-alt border border-theme text-left cursor-pointer"
            >
              <div
                className={`w-9 h-5 rounded-full relative transition-colors flex-shrink-0 ${
                  form.isPrivate ? 'bg-[var(--primary)]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    form.isPrivate ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </div>
              <div>
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <Lock size={12} /> Private channel
                </p>
                <p className="text-[11px] text-muted">Only invited members can view it</p>
              </div>
            </button>
          </div>

          <button
            onClick={handleCreate}
            disabled={loading || !form.name.trim()}
            className="btn-indigo w-full py-2.5 rounded-xl text-sm disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Creating...' : 'Create Channel'}
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
