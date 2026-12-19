import { motion, AnimatePresence } from 'framer-motion'
import { X, Download } from 'lucide-react'

export default function ImageLightbox({ src, onClose }) {
  if (!src) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <a
            href={src}
            download
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-2.5 rounded-xl bg-surface border border-theme text-main hover:bg-alt transition-colors"
          >
            <Download size={18} />
          </a>
          <button
            onClick={onClose}
            className="p-2.5 rounded-xl bg-surface border border-theme text-main hover:bg-alt transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <motion.img
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          src={src}
          alt="Full view"
          className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl border border-theme"
          onClick={(e) => e.stopPropagation()}
        />
      </motion.div>
    </AnimatePresence>
  )
}
