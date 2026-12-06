import { useId } from 'react';
import { AudioLines, Volume2, VolumeX } from 'lucide-react';
import { IconButton } from './IconButton.jsx';
import { useScrub } from '../hooks/useScrub.js';
import { formatTime } from '../utils.js';

const POINTS = 64;

/**
 * Deterministic pseudo-waveform heights: a seeded PRNG (mulberry32) mixed with
 * a slow sine envelope. Same shape on every load, so recordings look identical.
 */
function buildHeights(count) {
  let a = 0x9e3779b9;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => {
    const x = i / (count - 1);
    const swell = 0.35 + 0.65 * Math.abs(Math.sin(x * Math.PI * 2.4 + 0.8));
    const h = swell * (0.55 + 0.45 * rand());
    return 0.18 + 0.82 * Math.min(1, h);
  });
}

// The waveform is a single zig-zag line: points alternate above / below the
// centre line by their height. Coordinates are 0-100 (SVG viewBox units).
const YS = buildHeights(POINTS).map((h, i) => 50 + (i % 2 === 0 ? -1 : 1) * h * 46);
const LINE = YS.map((y, i) => `${((i / (POINTS - 1)) * 100).toFixed(2)},${y.toFixed(2)}`).join(' ');

/** Y position (0-100) of the line at progress p, so the thumb can ride it. */
function yAt(p) {
  const f = p * (POINTS - 1);
  const i = Math.min(POINTS - 2, Math.floor(f));
  return YS[i] + (YS[i + 1] - YS[i]) * (f - i);
}

/** Click-and-drag line-waveform seek bar with a thumb, times and a mute button. */
export default function WaveformScrubber({ progress, currentTime, duration, onSeek, muted, onToggleMute }) {
  const { scrub, handlers } = useScrub(onSeek);
  const shown = scrub ?? progress;
  const shownTime = scrub === null ? currentTime : scrub * duration;
  // useId() returns ids like ":r1:"; colons break url(#...) references.
  const clipId = `wf-${useId().replace(/:/g, '')}`;

  return (
    <div className="wf">
      <div className="wf-row">
        <IconButton
          label={muted ? 'Unmute' : 'Mute'}
          aria-pressed={muted}
          className="glass-btn wf-vol"
          onClick={onToggleMute}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </IconButton>

        <div
          className={`wf-track${scrub !== null ? ' is-scrubbing' : ''}`}
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(shown * 100)}
          aria-valuetext={`${formatTime(shownTime)} of ${formatTime(duration)}`}
          {...handlers}
        >
          <svg className="wf-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              {/* Violet→pink paint for the played portion (referenced from CSS). */}
              <linearGradient id="wf-played-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
              {/* Reveals the "played" copy of the line up to the playhead. */}
              <clipPath id={clipId}>
                <rect x="0" y="0" width={shown * 100} height="100" />
              </clipPath>
            </defs>
            <polyline className="wf-line" points={LINE} />
            <polyline className="wf-line is-played" points={LINE} clipPath={`url(#${clipId})`} />
          </svg>

          <span className="wf-thumb" style={{ left: `${shown * 100}%`, top: `${yAt(shown)}%` }} aria-hidden="true">
            <AudioLines size={13} strokeWidth={2.6} />
          </span>
        </div>
      </div>

      <div className="wf-times">
        <span>{formatTime(shownTime)}</span>
        <span>&minus;{formatTime(duration - shownTime)}</span>
      </div>
    </div>
  );
}
