import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import CurrentPlayer from './components/CurrentPlayer.jsx';
import NewPlayer from './components/NewPlayer.jsx';
import { useAudio } from './hooks/useAudio.js';
import { useMediaQuery } from './hooks/useMediaQuery.js';

// BASE_URL keeps the track path correct if you deploy under a sub-path.
const TRACK_SRC = `${import.meta.env.BASE_URL}track.mp3`;
const EASE = [0.22, 1, 0.36, 1];

const MODES = [
  { id: 'current', label: 'Current' },
  { id: 'concept', label: 'Concept (unofficial)' },
  { id: 'side', label: 'Side by side', desktopOnly: true },
];

// Parent animates in (fade + scale + slide) and staggers its children, which
// matters in side-by-side mode where two phones enter one after the other.
const stageVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 16 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE, staggerChildren: 0.09 },
  },
  exit: { opacity: 0, scale: 0.98, y: -8, transition: { duration: 0.2 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

/** Labelled phone-shaped frame that holds one player. */
function Showcase({ kind, title, children }) {
  return (
    <motion.section className="showcase" variants={itemVariants} aria-label={`${kind}: ${title}`}>
      <span className={`chip chip--${kind}`}>
        <i aria-hidden="true" />
        {kind}
        <small>{title}</small>
      </span>
      <div className="phone">{children}</div>
    </motion.section>
  );
}

export default function App() {
  // ONE audio instance shared by both players, so they always stay in sync.
  const audio = useAudio(TRACK_SRC);
  const { toggle, seekBy, toggleMute, error } = audio;

  const isDesktop = useMediaQuery('(min-width: 1000px)');
  const [mode, setMode] = useState('current');
  // If the window shrinks below 1000px while in side-by-side, fall back.
  const view = mode === 'side' && !isDesktop ? 'concept' : mode;
  const modes = MODES.filter((m) => !m.desktopOnly || isDesktop);

  // Global shortcuts: Space = play/pause, Left/Right = seek 5s, M = mute.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) {
        return;
      }
      switch (e.code) {
        case 'Space':
          e.preventDefault(); // stop page scroll
          if (!e.repeat) toggle();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          seekBy(-5);
          break;
        case 'ArrowRight':
          e.preventDefault();
          seekBy(5);
          break;
        case 'KeyM':
          if (!e.repeat) toggleMute();
          break;
        default:
      }
    };
    // Buttons activate on Space *keyup*. Cancel it so a focused button
    // doesn't also fire a click on top of our global toggle.
    const onKeyUp = (e) => {
      if (e.code === 'Space') e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [toggle, seekBy, toggleMute]);

  return (
    // reducedMotion="user": Framer skips transform animations for people who
    // ask their OS for reduced motion.
    <MotionConfig reducedMotion="user">
      <div className="app" data-view={view}>
        <div className="bg-glow" aria-hidden="true">
          <div className="glow glow-cool" />
          <div className="glow glow-warm" />
        </div>

        <header className="top">
          <span className="eyebrow">Design concept</span>
          <h1>Now Playing Redesign</h1>

          <div className="seg" role="group" aria-label="View">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                className="seg-btn"
                aria-pressed={view === m.id}
                onClick={() => setMode(m.id)}
              >
                {view === m.id && (
                  <motion.span
                    layoutId="seg-pill"
                    className="seg-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="seg-label">{m.label}</span>
              </button>
            ))}
          </div>

          <p className="hint">
            <kbd>Space</kbd> play · <kbd>←</kbd>
            <kbd>→</kbd> seek 5s · <kbd>M</kbd> mute
          </p>
        </header>

        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}

        <AnimatePresence mode="wait">
          <motion.main
            key={view}
            className={`stage stage--${view}`}
            variants={stageVariants}
            initial="hidden"
            animate="show"
            exit="exit"
          >
            {(view === 'current' || view === 'side') && (
              <Showcase kind="before" title="Current layout">
                <CurrentPlayer audio={audio} />
              </Showcase>
            )}
            {(view === 'concept' || view === 'side') && (
              <Showcase kind="after" title="Concept (unofficial)">
                <NewPlayer audio={audio} />
              </Showcase>
            )}
          </motion.main>
        </AnimatePresence>

        <footer className="foot">Unofficial concept. Not affiliated with Spotify.</footer>
      </div>
    </MotionConfig>
  );
}
