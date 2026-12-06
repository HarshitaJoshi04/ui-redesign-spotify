// Shared constants and tiny helpers.

export const TRACK = {
  title: 'Monsoon Static',
  artist: 'Paper Lanterns',
};

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/** 0:00 style time. Non-finite / negative values render as 0:00. */
export function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
