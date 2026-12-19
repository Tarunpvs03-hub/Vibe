import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Play, ArrowRight } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import BrandLogo from '../components/ui/BrandLogo'
import ThemeToggle from '../components/ui/ThemeToggle'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, isLoading } = useAuthStore()
  const [form, setForm] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFieldErrors({})
    setServerError('')

    const result = await login(form.email.trim(), form.password)
    if (result.success) {
      toast.success('Welcome back!')
      navigate('/app')
    } else {
      setFieldErrors(result.fieldErrors || {})
      setServerError(result.error)
      toast.error(result.error)
    }
  }

  const demoLogin = async () => {
    setFieldErrors({})
    setServerError('')
    setForm({ email: 'alex@vibe.app', password: 'password123' })
    const result = await login('alex@vibe.app', 'password123')
    if (result.success) {
      toast.success('Signed in as Alex Chen')
      navigate('/app')
    } else {
      setServerError(result.error)
      toast.error(result.error)
    }
  }

  return (
    <div className="min-h-screen h-screen overflow-y-auto bg-page flex flex-col items-center justify-center p-5 relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md card-surface rounded-2xl p-7 sm:p-8 shadow-elevated">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex flex-col items-center gap-2.5">
            <BrandLogo size={44} />
            <h1 className="font-display text-2xl font-bold tracking-tight">Welcome back to Relay</h1>
          </Link>
          <p className="text-sm text-muted mt-1">Sign in to your messaging workspace</p>
        </div>

        {/* 1-Click Demo Login */}
        <button
          type="button"
          onClick={demoLogin}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-text)] border border-[var(--primary)]/20 hover:border-[var(--primary)]/40 text-sm font-semibold transition-all mb-5 cursor-pointer"
        >
          <Play size={14} className="fill-current" />
          <span>Instant Demo Access (Alex Chen)</span>
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1 h-px bg-[var(--border-color)]" />
          <span className="text-xs text-subtle">or sign in with credentials</span>
          <div className="flex-1 h-px bg-[var(--border-color)]" />
        </div>

        {serverError && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-600 dark:text-red-400">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-main mb-1.5">
              Username or Email
            </label>
            <input
              type="text"
              required
              autoFocus
              value={form.email}
              onChange={(e) => {
                setForm((p) => ({ ...p, email: e.target.value }))
                setFieldErrors((p) => ({ ...p, email: undefined }))
              }}
              placeholder="alex_dev or alex@vibe.app"
              className={`w-full px-3.5 py-2.5 bg-alt border rounded-xl text-sm text-main placeholder:text-subtle focus:outline-none focus:bg-surface transition-all ${
                fieldErrors.email
                  ? 'border-red-500'
                  : 'border-theme focus:border-[var(--primary)]'
              }`}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-500">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-main mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={form.password}
                onChange={(e) => {
                  setForm((p) => ({ ...p, password: e.target.value }))
                  setFieldErrors((p) => ({ ...p, password: undefined }))
                }}
                placeholder="••••••••"
                className={`w-full px-3.5 pr-10 py-2.5 bg-alt border rounded-xl text-sm text-main placeholder:text-subtle focus:outline-none focus:bg-surface transition-all ${
                  fieldErrors.password
                    ? 'border-red-500'
                    : 'border-theme focus:border-[var(--primary)]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle hover:text-main transition-colors"
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-500">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-indigo w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50 mt-2 cursor-pointer"
          >
            <span>{isLoading ? 'Signing in...' : 'Sign in'}</span>
            <ArrowRight size={15} />
          </button>
        </form>

        <p className="text-center text-xs text-muted mt-6">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-[var(--primary)] font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}
