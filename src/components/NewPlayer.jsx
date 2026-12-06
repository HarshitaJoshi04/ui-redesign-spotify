import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, ListMusic, Repeat, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import { IconButton, PlayPauseIcon } from './IconButton.jsx';
import RadialVisualizer from './RadialVisualizer.jsx';
import WaveformScrubber from './WaveformScrubber.jsx';
import { TRACK } from '../utils.js';

// Original placeholder lyrics for the demo "L" panel.
const LYRICS = [
  'Rain taps the tin roof like a half-remembered song',
  'The radio hums between stations all night long',
  'Paper lanterns drifting over flooded streets',
  'Every puddle holds a sky where our two shadows meet',
  'Turn the static up, let the monsoon in',
  'We were never lost, just tuning in',
];

/** AFTER: the redesigned now-playing screen. */
export default function NewPlayer({ audio }) {
  const { playing, progress, currentTime, duration, muted, analyserRef, toggle, seek, seekBy, toggleMute } = audio;
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [liked, setLiked] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const glowRef = useRef(null);
  const cardRef = useRef(null);

  // The visualizer reports bass energy every frame. We write straight to the
  // DOM (not React state) so the glow/card pulse costs no re-renders.
  const handleLevel = useCallback((lvl) => {
    const glow = glowRef.current;
    const card = cardRef.current;
    if (glow) {
      glow.style.opacity = String(0.8 + lvl * 0.2);
      glow.style.transform = `scale(${1 + lvl * 0.05})`;
    }
    if (card) card.style.transform = `scale(${1 + lvl * 0.012})`;
  }, []);

  const activeLine = Math.min(LYRICS.length - 1, Math.floor(progress * LYRICS.length));

  return (
    <div className="np">
      {/* Soft colour glow at the top, tinted to match the artwork. */}
      <div className="np-glow" ref={glowRef} aria-hidden="true" />

      <div className="np-top">
        <IconButton label={playing ? 'Pause' : 'Play'} className="glass-btn is-solid" onClick={toggle}>
          <PlayPauseIcon playing={playing} size={18} />
        </IconButton>
        <IconButton
          label="Lyrics"
          aria-pressed={lyricsOpen}
          className="glass-btn"
          onClick={() => setLyricsOpen((v) => !v)}
        >
          L
        </IconButton>
      </div>

      <section className="np-card" ref={cardRef} aria-label="Now playing artwork">
        {/* Layered radial gradients = the "album art". */}
        <span className="blob blob-orange" />
        <span className="blob blob-magenta" />
        <span className="blob blob-purple" />
        <span className="blob blob-gold" />

        <RadialVisualizer analyserRef={analyserRef} playing={playing} onToggle={toggle} onLevel={handleLevel} />

        <div className="np-fade">
          <h2>{TRACK.title}</h2>
          <p>{TRACK.artist}</p>
        </div>

        <AnimatePresence>
          {lyricsOpen && (
            <motion.div
              className="lyrics"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {LYRICS.map((line, i) => (
                <p key={line} className={`lyric${i === activeLine ? ' is-active' : ''}`}>
                  {line}
                </p>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <WaveformScrubber
        progress={progress}
        currentTime={currentTime}
        duration={duration}
        onSeek={seek}
        muted={muted}
        onToggleMute={toggleMute}
      />

      <div className={`np-controls${playing ? ' is-playing' : ''}`}>
        {/* Single-track demo: Previous restarts, Next skips ahead 15s. */}
        <IconButton label="Previous" className="np-side" onClick={() => seek(0)}>
          <SkipBack size={24} fill="currentColor" />
        </IconButton>

        <div className="np-play-wrap">
          <span className="np-play-glow" aria-hidden="true" />
          <motion.button
            type="button"
            className="np-play"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={toggle}
            whileHover={{ scale: 1.05 }}
            whileTap={{
              scale: 0.94,
              boxShadow: '0 0 0 10px rgba(139,92,246,0.18), 0 0 48px rgba(236,72,153,0.6)',
            }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          >
            <PlayPauseIcon playing={playing} size={34} />
          </motion.button>
        </div>

        <IconButton label="Next" className="np-side" onClick={() => seekBy(15)}>
          <SkipForward size={24} fill="currentColor" />
        </IconButton>
      </div>

      <div className="np-extras">
        <IconButton
          label="Shuffle"
          aria-pressed={shuffle}
          className={`np-extra${shuffle ? ' is-on' : ''}`}
          onClick={() => setShuffle((v) => !v)}
        >
          <Shuffle size={20} />
        </IconButton>
        <IconButton
          label={liked ? 'Remove from liked songs' : 'Save to liked songs'}
          aria-pressed={liked}
          className={`np-extra${liked ? ' is-on' : ''}`}
          onClick={() => setLiked((v) => !v)}
        >
          <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
        </IconButton>
        <IconButton
          label="Repeat"
          aria-pressed={repeat}
          className={`np-extra${repeat ? ' is-on' : ''}`}
          onClick={() => setRepeat((v) => !v)}
        >
          <Repeat size={20} />
        </IconButton>
        <IconButton label="Queue" className="np-extra">
          <ListMusic size={20} />
        </IconButton>
      </div>
    </div>
  );
}
