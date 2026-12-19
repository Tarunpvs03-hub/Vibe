import { motion } from 'framer-motion'
import { Hash, Users, Zap, Menu, Search, ArrowRight } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useSocketStore } from '../../store/socketStore'
import { useChatStore } from '../../store/chatStore'
import BrandLogo from '../ui/BrandLogo'
import ThemeToggle from '../ui/ThemeToggle'

export default function WelcomePane({ onOpenQuickSwitcher }) {
  const { user } = useAuthStore()
  const { connected } = useSocketStore()
  const { setMobileSidebarOpen } = useChatStore()

  return (
    <div className="flex-1 flex flex-col bg-page relative overflow-hidden">
      {/* Mobile / Top utility header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-theme bg-surface md:bg-transparent md:border-b-0">
        <div className="flex items-center gap-3 md:hidden">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="p-2 -ml-1 rounded-lg hover:bg-alt text-muted hover:text-main"
          >
            <Menu size={18} />
          </button>
          <BrandLogo size={26} />
          <span className="font-display font-bold text-sm">Relay</span>
        </div>
        <div className="ml-auto md:hidden">
          <ThemeToggle />
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md card-surface rounded-2xl p-7 shadow-elevated text-center"
        >
          <div className="flex justify-center mb-4">
            <BrandLogo size={46} />
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium mb-4 bg-alt border border-theme">
            <span
              className={`w-2 h-2 rounded-full ${
                connected ? 'bg-emerald-500 online-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="text-muted">{connected ? 'Connected live' : 'Connecting...'}</span>
          </div>

          <h2 className="font-display text-xl font-bold tracking-tight mb-2">
            Welcome back, {user?.displayName?.split(' ')[0] || user?.username}
          </h2>
          <p className="text-sm text-muted mb-6 leading-relaxed">
            Choose a conversation from the sidebar or press{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-alt border border-theme text-xs text-main mono">
              ⌘K
            </kbd>{' '}
            to jump straight to any channel or person.
          </p>

          <button
            onClick={onOpenQuickSwitcher}
            className="w-full mb-5 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-alt border border-theme hover:border-theme-strong text-xs text-muted hover:text-main transition-all cursor-pointer"
          >
            <Search size={14} className="text-[var(--primary)]" />
            <span>Quick jump to channel or person...</span>
            <ArrowRight size={13} className="ml-auto text-subtle" />
          </button>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              { icon: Hash, label: 'Channels', tint: 'text-indigo-500' },
              { icon: Users, label: 'Friends', tint: 'text-emerald-500' },
              { icon: Zap, label: 'Real-time', tint: 'text-sky-500' },
            ].map(({ icon: Icon, label, tint }) => (
              <div key={label} className="rounded-xl bg-alt border border-theme p-3">
                <Icon size={17} className={`${tint} mx-auto mb-1`} />
                <p className="text-xs font-medium text-muted">{label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
