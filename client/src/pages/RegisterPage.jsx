import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight, Check } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import BrandLogo from '../components/ui/BrandLogo'
import ThemeToggle from '../components/ui/ThemeToggle'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register, isLoading } = useAuthStore()
  const [form, setForm] = useState({
    displayName: '',
    username: '',
    email: '',
    password: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [showPass, setShowPass] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFieldErrors({})
    setServerError('')

    const cleanUsername = form.username.trim().replace(/\s+/g, '_')
    if (cleanUsername.length < 3) {
      const msg = 'Username must be at least 3 characters'
      setFieldErrors({ username: msg })
      return toast.error(msg)
    }
    if (form.password.length < 6) {
      const msg = 'Password must be at least 6 characters'
      setFieldErrors({ password: msg })
      return toast.error(msg)
    }

    const result = await register(
      cleanUsername,
      form.email.trim(),
      form.password,
      form.displayName.trim()
    )

    if (result.success) {
      toast.success('Account created! Welcome to Vibe')
      navigate('/app')
    } else {
      setFieldErrors(result.fieldErrors || {})
      setServerError(result.error)
      toast.error(result.error)
    }
  }

  const passwordValid = form.password.length >= 6

  return (
    <div className="min-h-screen h-screen overflow-y-auto bg-page flex flex-col items-center justify-center p-5 relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md card-surface rounded-2xl p-7 sm:p-8 shadow-elevated">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex flex-col items-center gap-2.5">
            <BrandLogo size={44} />
            <h1 className="font-display text-2xl font-bold tracking-tight">Create your account</h1>
          </Link>
          <p className="text-sm text-muted mt-1">Join Vibe and start collaborating in seconds</p>
        </div>

        {serverError && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-600 dark:text-red-400">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-main mb-1.5">
              Display Name <span className="font-normal text-subtle">(optional)</span>
            </label>
            <input
              type="text"
              value={form.displayName}
              onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
              placeholder="Alex Chen"
              maxLength={50}
              className="w-full px-3.5 py-2.5 bg-alt border border-theme focus:border-[var(--primary)] focus:bg-surface rounded-xl text-sm text-main placeholder:text-subtle focus:outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-main mb-1.5">Username</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-subtle">
                @
              </span>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => {
                  setForm((p) => ({ ...p, username: e.target.value }))
                  setFieldErrors((p) => ({ ...p, username: undefined }))
                }}
                placeholder="alex_dev"
                className={`w-full pl-8 pr-3.5 py-2.5 bg-alt border rounded-xl text-sm text-main placeholder:text-subtle focus:outline-none focus:bg-surface transition-all ${
                  fieldErrors.username
                    ? 'border-red-500'
                    : 'border-theme focus:border-[var(--primary)]'
                }`}
              />
            </div>
            {fieldErrors.username ? (
              <p className="mt-1 text-xs text-red-500">{fieldErrors.username}</p>
            ) : (
              <p className="mt-1 text-[11px] text-subtle">
                3–24 characters (letters, numbers, _, ., -)
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-main mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => {
                setForm((p) => ({ ...p, email: e.target.value }))
                setFieldErrors((p) => ({ ...p, email: undefined }))
              }}
              placeholder="you@example.com"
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
                placeholder="At least 6 characters"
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
            {fieldErrors.password ? (
              <p className="mt-1 text-xs text-red-500">{fieldErrors.password}</p>
            ) : (
              <p
                className={`mt-1 text-[11px] flex items-center gap-1 ${
                  passwordValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-subtle'
                }`}
              >
                {passwordValid && <Check size={12} />}
                Minimum 6 characters
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-indigo w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50 mt-2 cursor-pointer"
          >
            <span>{isLoading ? 'Creating account...' : 'Create account'}</span>
            <ArrowRight size={15} />
          </button>
        </form>

        <p className="text-center text-xs text-muted mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-[var(--primary)] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
