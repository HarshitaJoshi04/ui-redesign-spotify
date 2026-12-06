import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';

/**
 * Round icon button with the shared hover (1.05) / press (0.95) behaviour.
 * `label` becomes the aria-label. Extra props pass straight to the button.
 */
export function IconButton({ label, className = '', children, ...rest }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      className={`icon-btn ${className}`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/** Play / pause glyph that morphs with a quick scale + rotate swap. */
export function PlayPauseIcon({ playing, size = 28 }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={playing ? 'pause' : 'play'}
        className="pp-icon"
        initial={{ scale: 0.5, opacity: 0, rotate: -25 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        exit={{ scale: 0.5, opacity: 0, rotate: 25 }}
        transition={{ duration: 0.14 }}
      >
        {playing ? (
          <Pause size={size} fill="currentColor" />
        ) : (
          // Nudge right: a triangle looks off-centre when geometrically centred.
          <Play size={size} fill="currentColor" style={{ marginLeft: size * 0.08 }} />
        )}
      </motion.span>
    </AnimatePresence>
  );
}
