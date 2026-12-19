import { useState } from 'react'

export default function Avatar({ src, name = '', size = 36, className = '' }) {
  const [imgError, setImgError] = useState(false)

  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const palettes = [
    'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
    'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    'bg-sky-500/15 text-sky-600 dark:text-sky-300',
    'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    'bg-violet-500/15 text-violet-600 dark:text-violet-300',
  ]

  const index = (name ? name.charCodeAt(0) : 0) % palettes.length

  return (
    <div
      className={`rounded-full overflow-hidden flex-shrink-0 border border-theme bg-alt ${className}`}
      style={{ width: size, height: size }}
    >
      {src && !imgError ? (
        <img
          src={src}
          alt={name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className={`w-full h-full flex items-center justify-center font-semibold ${palettes[index]}`}>
          <span style={{ fontSize: size * 0.36 }}>{initials || '?'}</span>
        </div>
      )}
    </div>
  )
}
