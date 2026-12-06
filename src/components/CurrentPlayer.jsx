import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Ellipsis, Heart, ListMusic, Repeat, Shuffle, SkipBack, SkipForward, Speaker } from 'lucide-react';
import { IconButton, PlayPauseIcon } from './IconButton.jsx';
import { useScrub } from '../hooks/useScrub.js';
import { TRACK, formatTime } from '../utils.js';

/**
 * BEFORE: a simplified, typical "modern streaming app" now-playing screen.
 * Generic icons (lucide), made-up track, CSS-drawn artwork.
 */
export default function CurrentPlayer({ audio }) {
  const { playing, progress, currentTime, duration, toggle, seek, seekBy } = audio;
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [liked, setLiked] = useState(false);
  const { scrub, handlers } = useScrub(seek);

  // While dragging, show the drag position instead of the real one.
  const shown = scrub ?? progress;
  const shownTime = scrub === null ? currentTime : scrub * duration;

  return (
    <div className="cp">
      <header className="cp-head">
        <IconButton label="Minimize player" className="cp-ghost">
          <ChevronDown size={26} />
        </IconButton>
        <div className="cp-head-title">
          <span>Playing from playlist</span>
          <strong>Late Night Rain</strong>
        </div>
        <IconButton label="More options" className="cp-ghost">
          <Ellipsis size={22} />
        </IconButton>
      </header>

      <div className="cp-art-wrap">
        <div className="cp-art" role="img" aria-label={`Album art for ${TRACK.title}`}>
          <span className="lantern l1" />
          <span className="lantern l2" />
          <span className="lantern l3" />
          <span className="cp-art-text">
            {TRACK.artist}
            <b>{TRACK.title}</b>
          </span>
        </div>
      </div>

      <div className="cp-info">
        <div className="cp-meta">
          <h2>{TRACK.title}</h2>
          <p>{TRACK.artist}</p>
        </div>
        <IconButton
          label={liked ? 'Remove from liked songs' : 'Save to liked songs'}
          aria-pressed={liked}
          className={`cp-ghost cp-heart${liked ? ' is-on' : ''}`}
          onClick={() => setLiked((v) => !v)}
        >
          <Heart size={24} fill={liked ? 'currentColor' : 'none'} />
        </IconButton>
      </div>

      <div className="cp-progress">
        <div
          className="cp-bar"
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(shown * 100)}
          aria-valuetext={`${formatTime(shownTime)} of ${formatTime(duration)}`}
          {...handlers}
        >
          <div className="cp-bar-track">
            <div className="cp-bar-fill" style={{ width: `${shown * 100}%` }} />
            <div className="cp-bar-dot" style={{ left: `${shown * 100}%` }} />
          </div>
        </div>
        <div className="cp-times">
          <span>{formatTime(shownTime)}</span>
          <span>-{formatTime(duration - shownTime)}</span>
        </div>
      </div>

      <div className="cp-controls">
        <IconButton
          label="Shuffle"
          aria-pressed={shuffle}
          className="cp-side"
          onClick={() => setShuffle((v) => !v)}
        >
          <Shuffle size={22} />
        </IconButton>
        <IconButton label="Previous" className="cp-skip" onClick={() => seek(0)}>
          <SkipBack size={30} fill="currentColor" />
        </IconButton>
        <motion.button
          type="button"
          className="cp-play"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={toggle}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        >
          <PlayPauseIcon playing={playing} size={28} />
        </motion.button>
        {/* Single-track demo: "Next" skips ahead 15s instead of changing track. */}
        <IconButton label="Next" className="cp-skip" onClick={() => seekBy(15)}>
          <SkipForward size={30} fill="currentColor" />
        </IconButton>
        <IconButton
          label="Repeat"
          aria-pressed={repeat}
          className="cp-side"
          onClick={() => setRepeat((v) => !v)}
        >
          <Repeat size={22} />
        </IconButton>
      </div>

      <div className="cp-foot" aria-hidden="true">
        <Speaker size={18} />
        <ListMusic size={18} />
      </div>
    </div>
  );
}
