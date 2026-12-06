# Now Playing Redesign

A portfolio-piece concept: a **before / after** of a music app's now-playing screen, built with React 18, Vite, Framer Motion and plain CSS. The redesign features a Web Audio radial visualizer, a draggable waveform scrubber and a gradient art card.

> **Unofficial concept. Not affiliated with Spotify.** All names, artwork and track info are made up, and icons come from the generic [lucide](https://lucide.dev) set.

## Run it

```bash
npm install
npm run dev
```

## Add the audio file

The app expects one royalty-free track at **`public/track.mp3`** (the folder already exists).

1. Download a track you have the right to use (for example from Pixabay Music or the Free Music Archive; check the license, and credit the artist if it requires it).
2. Rename it to `track.mp3` and drop it in `public/`.
3. Reload. Press the play button (or `Space`) to start; the audio engine only wakes up after your first click, per browser autoplay rules.

If the file is missing, the page shows a small notice instead of failing silently.

To change the displayed title / artist, edit `src/utils.js`.

## Controls

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `←` / `→` | Seek 5 seconds |
| `M` | Mute |

In this single-track demo, **Previous** restarts the song and **Next** skips ahead 15s.

## Project structure

```
src/
  App.jsx                      view toggle, side-by-side mode, keyboard shortcuts
  hooks/useAudio.js            shared audio engine (one instance feeds both players)
  hooks/useScrub.js            drag-to-seek logic
  hooks/useMediaQuery.js
  components/CurrentPlayer.jsx BEFORE
  components/NewPlayer.jsx     AFTER
  components/RadialVisualizer.jsx
  components/WaveformScrubber.jsx
  components/IconButton.jsx    shared hover / press behaviour
  styles.css
```

Notes on the non-obvious bits:

- `useAudio` builds `<audio> → Analyser → Gain → output` lazily on the first play click. Mute uses the Gain node, so the visualizer keeps moving while muted.
- The visualizer reads `getByteFrequencyData` every frame inside one `requestAnimationFrame` loop (cancelled on unmount) and eases each bar toward its target. It also reports bass energy so the card glow pulses without React re-renders.
- `prefers-reduced-motion` calms the visualizer, stops the drifting gradients and disables Framer transform animations.

## Deploy to Vercel

1. Put the project in a Git repo (include `public/track.mp3`) and push it to GitHub.
2. In Vercel choose **Add New → Project**, import the repo. The Vite preset is detected automatically (build command `npm run build`, output directory `dist`).
3. Click **Deploy**.

Or from the terminal: `npx vercel` and follow the prompts.

## Suggested X post

> Redesigned a music app's now-playing screen 🎧
>
> Before → After: a gradient art card, a radial visualizer driven by live audio (Web Audio API), and a draggable waveform scrubber.
>
> Built with React + Framer Motion. Unofficial concept, not affiliated with Spotify.
>
> #UIDesign #ReactJS #FramerMotion #Frontend

Tip for the screen recording: start on **Current**, press play, then switch to **Concept (unofficial)** to show the transition. On a wide window, finish with **Side by side**.
