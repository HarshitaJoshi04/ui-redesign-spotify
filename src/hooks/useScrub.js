import { useRef, useState } from 'react';
import { clamp } from '../utils.js';

/**
 * Click-and-drag scrubbing for a horizontal track.
 *
 * Spread `handlers` on the track element. While dragging, `scrub` holds the
 * preview position (0-1) so the UI follows the pointer instantly; the real
 * seek is committed once on release (avoids hammering audio.currentTime).
 * `scrub` is null when not dragging.
 */
export function useScrub(onSeek) {
  const [scrub, setScrub] = useState(null);
  const active = useRef(false);

  const valueAt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width);
  };

  const handlers = {
    onPointerDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      active.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setScrub(valueAt(e));
    },
    onPointerMove(e) {
      if (active.current) setScrub(valueAt(e));
    },
    onPointerUp(e) {
      if (!active.current) return;
      active.current = false;
      setScrub(null);
      onSeek(valueAt(e));
    },
    onPointerCancel() {
      active.current = false;
      setScrub(null);
    },
  };

  return { scrub, handlers };
}
