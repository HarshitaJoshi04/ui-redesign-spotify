import { useEffect, useRef } from 'react';
import { IconButton, PlayPauseIcon } from './IconButton.jsx';
import { useMediaQuery } from '../hooks/useMediaQuery.js';

const BARS = 48; // fewer bars = wider gaps between them
const BUTTON_SIZE = 110; // px, the glass play/pause button in the middle
const GAP = 22; // px between the button edge and the start of each bar

/**
 * Canvas ring of 64 rounded bars around a translucent play/pause button.
 *
 * - Live mode: bar length comes from analyser.getByteFrequencyData().
 * - Idle mode (paused / no analyser yet): small bars that gently "breathe".
 * - Every bar eases toward its target (fast attack, slower release) so the
 *   motion stays smooth regardless of frame rate.
 * - `onLevel(0-1)` reports the bass energy each frame so the parent can pulse
 *   its glow without a React re-render.
 */
export default function RadialVisualizer({ analyserRef, playing, onToggle, onLevel }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  // The rAF loop reads these refs, so it never has to restart on re-render.
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const playingRef = useRef(playing);
  const reducedRef = useRef(reduced);
  const onLevelRef = useRef(onLevel);
  useEffect(() => {
    playingRef.current = playing;
    reducedRef.current = reduced;
    onLevelRef.current = onLevel;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas.getContext('2d');

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    let freq = null;
    const values = new Float32Array(BARS); // current (eased) bar heights, 0-1

    // Size the backing store for the device pixel ratio so bars stay crisp.
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); // clamp after tab switches
      last = now;
      const t = now / 1000;
      const reduce = reducedRef.current;
      const analyser = analyserRef.current;
      const live = playingRef.current && analyser;

      if (live) {
        if (!freq || freq.length !== analyser.frequencyBinCount) {
          freq = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteFrequencyData(freq);
      }

      const innerR = BUTTON_SIZE / 2 + GAP;
      // Keep bars short: their tips never reach past ~35% of the card width
      // from the centre (and stay clear of the vertical edges), which also
      // leaves the middle (button) area empty.
      const radiusCap = Math.min(w * 0.35, Math.min(w, h) / 2 - 12);
      const maxLen = Math.max(10, radiusCap - innerR);
      const minLen = 5;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round'; // rounded tips
      ctx.lineWidth = Math.max(2.5, Math.min(6, ((2 * Math.PI * innerR) / BARS) * 0.44));

      let bass = 0;
      let bassCount = 0;

      for (let i = 0; i < BARS; i++) {
        // Mirror left/right so the ring is symmetric: k runs 0..31 then back.
        const k = i < BARS / 2 ? i : BARS - 1 - i;
        const tN = k / (BARS / 2 - 1); // 0 = lowest frequency, 1 = highest

        let target;
        if (live) {
          // Spread bars across the useful part of the spectrum with a curve
          // that gives bass/mids more bars than the (quiet) top end.
          const bin = Math.min(freq.length - 1, Math.floor(1 + Math.pow(tN, 1.6) * freq.length * 0.62));
          target = Math.min(1, (freq[bin] / 255) * (1 + tN * 0.7)); // lift highs a bit
          target = Math.pow(target, 1.35); // more contrast between quiet and loud
          if (reduce) target *= 0.45; // calmer motion
        } else {
          // Breathing: tiny bars with a slow travelling wave.
          target = reduce ? 0.05 : 0.07 + 0.045 * Math.sin(t * 1.7 + i * 0.42);
        }

        // Frame-rate independent easing: fast attack, slower release.
        const rate = target > values[i] ? 14 : 5.5;
        values[i] += (target - values[i]) * (1 - Math.exp(-rate * dt));
        const v = values[i];

        if (k < 5) {
          bass += v;
          bassCount++;
        }

        // Half-bar offset keeps the ring symmetric about the vertical axis.
        const angle = Math.PI / 2 + ((i + 0.5) / BARS) * Math.PI * 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const len = minLen + v * (maxLen - minLen);

        ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.65 * Math.min(1, v * 1.6)})`;
        ctx.beginPath();
        ctx.moveTo(cx + cos * innerR, cy + sin * innerR);
        ctx.lineTo(cx + cos * (innerR + len), cy + sin * (innerR + len));
        ctx.stroke();
      }

      if (onLevelRef.current) {
        const level = reduce ? 0 : Math.min(1, Math.max(0, bass / bassCount - 0.08) * 1.3);
        onLevelRef.current(level);
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [analyserRef]);

  return (
    <div className="viz" ref={wrapRef}>
      <canvas ref={canvasRef} className="viz-canvas" aria-hidden="true" />
      <IconButton
        label={playing ? 'Pause' : 'Play'}
        className="viz-btn"
        onClick={onToggle}
      >
        <PlayPauseIcon playing={playing} size={40} />
      </IconButton>
    </div>
  );
}
