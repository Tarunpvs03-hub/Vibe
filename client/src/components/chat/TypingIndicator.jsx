import { motion } from 'framer-motion'

export default function TypingIndicator({ count }) {
  const label = count === 1 ? 'typing' : `${count} typing`

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      className="flex items-center gap-2 px-2 py-1.5"
    >
      <div className="flex gap-1 px-3 py-2 rounded-full bg-surface border border-theme shadow-card">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] typing-bounce"
            style={{ animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </div>
      <span className="text-xs text-muted">{label}...</span>
    </motion.div>
  )
}
