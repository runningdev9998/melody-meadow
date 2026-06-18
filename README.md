# 🎵 Melody Meadow

A children's music game built with **Next.js (App Router)**, **TypeScript**, and the
**Web Audio API**. Designed as a focused MVP that demonstrates real-time audio
synthesis, precise scheduling, audio effects, and a playful, accessible UI.

> Tap the petals to make music, or play the Echo memory game where Pip the
> songbird sings a tune and you sing it back!

---

## ✨ What it shows off

### Web Audio API (the core skill)

Everything you hear is **synthesized in the browser** — there are **no audio
files**. The audio layer lives in `[src/lib/audio/](src/lib/audio)`:


| File             | Responsibility                                                                                                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AudioEngine.ts` | Single shared `AudioContext` + master signal chain: dry/reverb sends → master gain → **limiter** → **analyser** → speakers. The reverb is a `ConvolverNode` fed a **procedurally generated impulse response** (decaying noise) so no IR file is needed. |
| `instruments.ts` | Four synth voices (Music Box, Marimba, Synth, Bells) built from oscillators, biquad filters and **ADSR envelopes** via exponential gain ramps.                                                                                                          |
| `Sequencer.ts`   | A **lookahead scheduler** (the "Tale of Two Clocks" pattern): a coarse JS timer schedules notes precisely on the audio clock, and visuals are locked to the audio time via `requestAnimationFrame`.                                                     |
| `notes.ts`       | MIDI ↔ frequency helpers and pentatonic scale builders (so kids can never play a "wrong" note).                                                                                                                                                         |


Plus a canvas **frequency-bar visualizer** driven by an `AnalyserNode`
(`[Visualizer.tsx](src/components/Visualizer.tsx)`).

### Game / UX

- **Free Play** — 8 pentatonic pads, switchable timbres, live visualizer,
keyboard support (keys `1`–`8`), and a reverb "sparkle" toggle.
- **Echo Game** — Simon-style melody memory with growing sequences, lives,
scoring, and a reactive mascot.
- Bright, rounded, high-contrast, large touch targets, springy `framer-motion`
animations, and gesture-based audio unlocking (mobile friendly).

---

## 🚀 Getting started

Requires **Node.js 18.18+**.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

### Other scripts

```bash
npm run build   # production build
npm run start   # serve the production build
npm run lint    # eslint
```

---

## 🗂️ Project structure

```
src/
├── app/
│   ├── layout.tsx        # fonts, metadata, root layout
│   ├── page.tsx          # home / mode select
│   ├── play/page.tsx     # Free Play instrument
│   └── echo/page.tsx     # Echo memory game
├── components/
│   ├── SceneBackground.tsx
│   ├── Mascot.tsx        # "Pip" the songbird (animated SVG)
│   ├── TopBar.tsx
│   └── Visualizer.tsx    # AnalyserNode canvas visualizer
└── lib/
    ├── audio/            # the Web Audio engine (see table above)
    └── hooks/useAudioEngine.ts
```

---

## 🔊 A note on audio autoplay

Browsers start every `AudioContext` **suspended** until a user gesture. The
`useAudioEngine` hook exposes `unlock()`, which is called on the first
tap/click/keypress in each game mode to `resume()` the context.

## 🛠️ Ideas for extending

- Record & playback the child's own melody
- Note-name / solfège learning overlay
- Difficulty curve & star rewards persisted to `localStorage`
- A rhythm "falling notes" mode using the same `Sequencer`

