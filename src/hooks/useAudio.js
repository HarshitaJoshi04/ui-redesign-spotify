import { useCallback, useEffect, useRef, useState } from 'react';
import { clamp } from '../utils.js';

/**
 * One shared audio engine for every player on screen.
 *
 * Returns: playing, progress (0-1), currentTime, duration, toggle(), seek(p),
 * analyserRef — plus a few extras the UI needs: muted, toggleMute(),
 * seekBy(seconds) and error.
 *
 * Audio graph (built lazily on the first play click, because browsers keep an
 * AudioContext suspended until a user gesture):
 *
 *   <audio> -> MediaElementSource -> Analyser -> Gain -> destination
 *
 * Mute is done with the Gain node (not audio.muted) so the analyser keeps
 * seeing the signal and the visualizer keeps moving while muted.
 */
export function useAudio(src) {
  const audioRef = useRef(null);
  const ctxRef = useRef(null);
  const gainRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(0);
  const mutedRef = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(null);

  // Create the <audio> element and wire its events.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = src;
    audioRef.current = audio;

    // While playing, poll currentTime every frame so the progress UI is
    // smooth (the native `timeupdate` event only fires ~4x per second).
    const tick = () => {
      setCurrentTime(audio.currentTime);
      rafRef.current = requestAnimationFrame(tick);
    };
    const onPlay = () => {
      setPlaying(true);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };
    const onPause = () => {
      setPlaying(false);
      cancelAnimationFrame(rafRef.current);
      setCurrentTime(audio.currentTime);
    };
    const onEnded = () => {
      cancelAnimationFrame(rafRef.current);
      setPlaying(false);
      audio.currentTime = 0;
      setCurrentTime(0);
    };
    const onMeta = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      setError(null);
    };
    const onError = () =>
      setError(`Couldn't load ${src}. Add your track at public/track.mp3 and reload.`);

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('durationchange', onMeta);
    audio.addEventListener('error', onError);

    return () => {
      cancelAnimationFrame(rafRef.current);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('durationchange', onMeta);
      audio.removeEventListener('error', onError);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (ctxRef.current) ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
      gainRef.current = null;
      analyserRef.current = null;
      audioRef.current = null;
    };
  }, [src]);

  // Build the Web Audio graph once. Must be called from a user gesture.
  const ensureGraph = useCallback(() => {
    if (ctxRef.current) return ctxRef.current;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;

    const ctx = new AC();
    const source = ctx.createMediaElementSource(audioRef.current);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256; // 128 frequency bins, plenty for 64 bars
    analyser.smoothingTimeConstant = 0.78;
    const gain = ctx.createGain();
    gain.gain.value = mutedRef.current ? 0 : 1;

    source.connect(analyser);
    analyser.connect(gain);
    gain.connect(ctx.destination);

    ctxRef.current = ctx;
    gainRef.current = gain;
    analyserRef.current = analyser;
    return ctx;
  }, []);

  const toggle = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    try {
      // If Web Audio is unavailable we still play; only the visualizer idles.
      const ctx = ensureGraph();
      if (ctx && ctx.state === 'suspended') await ctx.resume();
      await audio.play();
    } catch (err) {
      // AbortError = a pause() interrupted the play() promise; harmless.
      if (err && err.name !== 'AbortError') {
        setError(`Couldn't play ${src}. Check that public/track.mp3 exists and is a valid audio file.`);
      }
    }
  }, [ensureGraph, src]);

  /** Seek to a fraction (0-1) of the track. */
  const seek = useCallback((p) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    audio.currentTime = clamp(p) * audio.duration;
    setCurrentTime(audio.currentTime);
  }, []);

  /** Seek relative to the current position, in seconds (negative = back). */
  const seekBy = useCallback((seconds) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    audio.currentTime = clamp(audio.currentTime + seconds, 0, audio.duration);
    setCurrentTime(audio.currentTime);
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);

  // Apply mute through the gain node with a tiny ramp to avoid clicks.
  useEffect(() => {
    mutedRef.current = muted;
    const ctx = ctxRef.current;
    const gain = gainRef.current;
    if (ctx && gain) gain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.015);
  }, [muted]);

  return {
    playing,
    progress: duration ? clamp(currentTime / duration) : 0,
    currentTime,
    duration,
    muted,
    error,
    toggle,
    seek,
    seekBy,
    toggleMute,
    analyserRef,
  };
}
