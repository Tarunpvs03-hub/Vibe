import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Hash,
  ShieldCheck,
  Zap,
  Image as ImageIcon,
  Users,
  Send,
  Search,
  Sparkles,
  FileCode2,
  NotebookPen,
} from 'lucide-react'
import BrandLogo from '../components/ui/BrandLogo'
import ThemeToggle from '../components/ui/ThemeToggle'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

const initialThreads = {
  general: {
    id: 'general',
    label: 'general',
    kind: 'channel',
    meta: '24 members · 8 online',
    messages: [
      {
        id: 1,
        author: 'Alex Chen',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=alex',
        time: '10:24 AM',
        text: 'Morning team! Just pushed the real-time Socket.io read receipts and image lightbox.',
      },
      {
        id: 2,
        author: 'Sarah Kim',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
        time: '10:25 AM',
        text: 'Tested both light and dark modes — transitions feel super clean!',
      },
    ],
  },
  design: {
    id: 'design',
    label: 'design-team',
    kind: 'channel',
    meta: '12 members · 5 online',
    messages: [
      {
        id: 1,
        author: 'Sarah Kim',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
        time: '11:10 AM',
        text: 'Updated the avatar ring contrast and message spacing. Ready for review.',
      },
    ],
  },
  sarah: {
    id: 'sarah',
    label: 'Sarah Kim',
    kind: 'dm',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
    meta: 'Active now',
    messages: [
      {
        id: 1,
        author: 'Sarah Kim',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
        time: '11:42 AM',
        text: 'Hey! Try sending a quick message in this live preview box below.',
      },
      {
        id: 2,
        author: 'You',
        own: true,
        time: '11:43 AM',
        text: 'Looks crisp! Switching straight into the workspace next.',
      },
    ],
  },
}

const features = [
  {
    icon: NotebookPen,
    title: 'Live Collaborative Room Pad',
    desc: 'Every channel and DM includes a shared real-time notes & sprint pad synced instantly over Socket.io.',
    tint: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
  },
  {
    icon: FileCode2,
    title: 'Code Blocks & Workspace Feed',
    desc: 'Drop syntax-framed code snippets with one-click copy inside clean, left-aligned team channels.',
    tint: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  },
  {
    icon: Zap,
    title: 'Instant WebSocket Messaging',
    desc: 'Real-time direct messages and topic channels powered by Socket.io with live typing and presence.',
    tint: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  {
    icon: ImageIcon,
    title: 'Drag, Paste & Lightbox',
    desc: 'Drop images or paste screenshots directly from clipboard with Cloudinary CDN and full-screen viewing.',
    tint: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  {
    icon: Search,
    title: 'Quick Jump (⌘K)',
    desc: 'Filter conversations or jump instantly to any teammate or channel from your keyboard.',
    tint: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
  {
    icon: ShieldCheck,
    title: 'Production Security',
    desc: 'JWT access + rotating refresh tokens, bcrypt hashing, Helmet CSP, and per-route rate limiting.',
    tint: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const { login, isLoading } = useAuthStore()
  const [threads, setThreads] = useState(initialThreads)
  const [activeId, setActiveId] = useState('general')
  const [draft, setDraft] = useState('')

  const activeThread = threads[activeId]

  const handleDemo = async () => {
    const res = await login('alex@vibe.app', 'password123')
    if (res.success) {
      toast.success('Signed in as Alex Chen')
      navigate('/app')
    } else {
      navigate('/login')
    }
  }

  const sendPreviewMessage = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    const now = new Date()
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setThreads((prev) => ({
      ...prev,
      [activeId]: {
        ...prev[activeId],
        messages: [
          ...prev[activeId].messages,
          { id: Date.now(), author: 'You', own: true, time, text: draft.trim() },
        ],
      },
    }))
    setDraft('')
  }

  return (
    <div className="min-h-screen h-screen overflow-y-auto bg-page text-main">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-theme bg-surface/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo size={32} />
            <span className="font-display font-bold text-lg tracking-tight">Vibe</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              to="/login"
              className="text-sm font-medium text-muted hover:text-main transition-colors px-3 py-2"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="btn-indigo text-sm px-4 py-2 rounded-xl flex items-center gap-1.5"
            >
              Get Started
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 sm:pt-20 pb-14 text-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-text)] text-xs font-semibold mb-6">
            <Sparkles size={13} />
            Real-Time Team & Direct Messaging
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.1] mb-5">
            Messaging that feels fast, clear, and{' '}
            <span className="text-[var(--primary)]">effortless</span>
          </h1>

          <p className="text-base sm:text-lg text-muted max-w-2xl mx-auto mb-8 leading-relaxed">
            Connect instantly through direct messages, topic channels, live presence, and media
            sharing — powered by Node.js, PostgreSQL, Prisma, and Socket.io.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="btn-indigo px-6 py-3 rounded-xl text-sm flex items-center gap-2"
            >
              Create free account
              <ArrowRight size={15} />
            </Link>
            <button
              onClick={handleDemo}
              disabled={isLoading}
              className="px-6 py-3 rounded-xl card-surface hover:border-theme-strong text-sm font-semibold text-main transition-all cursor-pointer"
            >
              {isLoading ? 'Signing in...' : 'Instant Demo Workspace'}
            </button>
          </div>
        </motion.div>

        {/* Interactive Chat Window Preview */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.15 }}
          className="mt-14 card-surface rounded-2xl overflow-hidden shadow-elevated text-left"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[380px]">
            {/* Preview Sidebar */}
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-theme bg-alt/60 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <BrandLogo size={24} />
                    <span className="font-display font-bold text-sm">Vibe</span>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    Live Preview
                  </span>
                </div>

                <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle px-2 mb-1.5">
                  Channels
                </p>
                <div className="space-y-1 mb-5">
                  {['general', 'design'].map((id) => {
                    const t = threads[id]
                    const active = activeId === id
                    return (
                      <button
                        key={id}
                        onClick={() => setActiveId(id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                          active
                            ? 'bg-surface text-main font-semibold shadow-card border border-theme'
                            : 'text-muted hover:text-main hover:bg-surface/60'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Hash
                            size={14}
                            className={active ? 'text-[var(--primary)]' : 'text-subtle'}
                          />
                          {t.label}
                        </span>
                        <span className="text-xs text-subtle">{t.messages.length}</span>
                      </button>
                    )
                  })}
                </div>

                <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle px-2 mb-1.5">
                  Direct Messages
                </p>
                <button
                  onClick={() => setActiveId('sarah')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${
                    activeId === 'sarah'
                      ? 'bg-surface text-main font-semibold shadow-card border border-theme'
                      : 'text-muted hover:text-main hover:bg-surface/60'
                  }`}
                >
                  <div className="relative">
                    <img
                      src={threads.sarah.avatar}
                      alt="Sarah Kim"
                      className="w-7 h-7 rounded-full border border-theme"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-surface" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm leading-tight">Sarah Kim</p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Active now</p>
                  </div>
                </button>
              </div>

              <p className="hidden md:block text-[11px] text-subtle px-2 pt-3 border-t border-theme">
                Click any thread or send a test message →
              </p>
            </div>

            {/* Preview Messages */}
            <div className="md:col-span-8 flex flex-col bg-page/50">
              <div className="px-5 py-3.5 border-b border-theme bg-surface flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {activeThread.kind === 'channel' ? (
                    <div className="w-7 h-7 rounded-lg bg-[var(--primary-soft)] text-[var(--primary-text)] flex items-center justify-center">
                      <Hash size={14} />
                    </div>
                  ) : (
                    <img
                      src={activeThread.avatar}
                      alt={activeThread.label}
                      className="w-7 h-7 rounded-full border border-theme"
                    />
                  )}
                  <span className="font-semibold text-sm">{activeThread.label}</span>
                </div>
                <span className="text-xs text-muted">{activeThread.meta}</span>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[250px]">
                {activeThread.messages.map((m) =>
                  activeThread.kind === 'channel' ? (
                    <div key={m.id} className="flex items-start gap-3 rounded-xl px-2.5 py-2 hover:bg-surface/70 transition-colors">
                      <img
                        src={
                          m.avatar ||
                          'https://api.dicebear.com/7.x/avataaars/svg?seed=you'
                        }
                        alt={m.author}
                        className="w-8 h-8 rounded-lg border border-theme flex-shrink-0 mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-semibold text-main">{m.author}</span>
                          <span className="text-[11px] text-subtle">{m.time}</span>
                        </div>
                        <p className="text-sm text-main/90 leading-relaxed mt-0.5">{m.text}</p>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={m.id}
                      className={`flex items-end gap-2.5 ${m.own ? 'flex-row-reverse' : ''}`}
                    >
                      {!m.own && (
                        <img
                          src={m.avatar}
                          alt={m.author}
                          className="w-7 h-7 rounded-full border border-theme flex-shrink-0"
                        />
                      )}
                      <div className={`max-w-[78%] ${m.own ? 'text-right' : ''}`}>
                        <div
                          className={`flex items-baseline gap-2 mb-1 ${
                            m.own ? 'justify-end' : ''
                          }`}
                        >
                          {!m.own && (
                            <span className="text-xs font-semibold text-main">{m.author}</span>
                          )}
                          <span className="text-[11px] text-subtle">{m.time}</span>
                          {m.own && (
                            <span className="text-[10px] font-medium text-[var(--primary)]">
                              Seen
                            </span>
                          )}
                        </div>
                        <div
                          className={`inline-block px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            m.own ? 'bubble-own rounded-br-sm' : 'bubble-peer rounded-bl-sm'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>

              <form onSubmit={sendPreviewMessage} className="p-3.5 border-t border-theme bg-surface">
                <div className="flex items-center gap-2 bg-alt border border-theme rounded-xl px-3.5 py-2">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activeThread.kind === 'channel' ? '#' : ''}${
                      activeThread.label
                    }...`}
                    className="flex-1 bg-transparent text-sm text-main placeholder:text-subtle focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="btn-indigo px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5"
                  >
                    <span>Send</span>
                    <Send size={12} />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-2">
            Everything built for real conversations
          </h2>
          <p className="text-sm text-muted">
            Full-stack architecture from real-time sockets to media pipelines.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div
              key={f.title}
              className="card-surface rounded-2xl p-6 hover:border-theme-strong transition-all"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${f.tint}`}>
                <f.icon size={18} />
              </div>
              <h3 className="font-semibold text-base mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-theme py-7 px-5 sm:px-8 text-center text-xs text-muted">
        Vibe · Real-Time Workspace & Messaging App · React + Node.js + PostgreSQL + Prisma + Socket.io
      </footer>
    </div>
  )
}
