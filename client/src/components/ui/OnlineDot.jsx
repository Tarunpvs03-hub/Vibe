export default function OnlineDot({ online, size = 'md' }) {
  const sizes = { sm: 'w-2.5 h-2.5 border-2', md: 'w-3 h-3 border-2' }
  return (
    <div
      className={`absolute -bottom-0.5 -right-0.5 ${sizes[size]} rounded-full border-[var(--bg-surface)] ${
        online ? 'bg-emerald-500 online-pulse' : 'bg-slate-400 dark:bg-slate-600'
      }`}
    />
  )
}
