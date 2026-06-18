import { midiToFreq } from "./notes";

/**
 * A "voice" is a single note event. Each instrument knows how to build a small
 * graph of oscillators / filters / gains, shape it with an ADSR envelope, and
 * schedule it precisely against the AudioContext clock.
 *
 * Voices are fire-and-forget: every node is stopped at a known time and is then
 * garbage collected, so we never leak nodes even during fast play.
 */
export interface VoiceOptions {
  /** Absolute AudioContext time at which the note should start. */
  startTime: number;
  /** Note length in seconds (sustain portion). */
  duration: number;
  /** 0..1 loudness. */
  velocity: number;
  /** MIDI note number. */
  midi: number;
}

export interface Instrument {
  id: string;
  name: string;
  emoji: string;
  /** Tailwind gradient classes used for this instrument's pads. */
  gradient: string;
  /** Build + schedule one note. Returns the stop time for bookkeeping. */
  play(ctx: AudioContext, destination: AudioNode, opts: VoiceOptions): number;
}

/** Apply a classic ADSR envelope to a GainNode using exponential ramps. */
function applyEnvelope(
  gain: GainNode,
  ctx: AudioContext,
  startTime: number,
  duration: number,
  peak: number,
  env: { attack: number; decay: number; sustain: number; release: number },
): number {
  const { attack, decay, sustain, release } = env;
  const g = gain.gain;
  const sustainLevel = Math.max(0.0001, peak * sustain);

  g.cancelScheduledValues(startTime);
  g.setValueAtTime(0.0001, startTime);
  g.exponentialRampToValueAtTime(Math.max(0.0001, peak), startTime + attack);
  g.exponentialRampToValueAtTime(sustainLevel, startTime + attack + decay);

  const releaseStart = startTime + Math.max(attack + decay, duration);
  g.setValueAtTime(sustainLevel, releaseStart);
  g.exponentialRampToValueAtTime(0.0001, releaseStart + release);

  return releaseStart + release;
}

/** Music box: bright, plucky bell with a short shimmer — the default kids' sound. */
const musicBox: Instrument = {
  id: "musicBox",
  name: "Music Box",
  emoji: "🎶",
  gradient: "from-meadow-grape to-meadow-berry",
  play(ctx, destination, { startTime, duration, velocity, midi }) {
    const freq = midiToFreq(midi);
    const out = ctx.createGain();
    out.connect(destination);

    // Two partials (fundamental + a ringing octave-ish overtone) = bell timbre.
    const partials = [
      { ratio: 1, gain: 1 },
      { ratio: 3.01, gain: 0.35 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * p.ratio;
      const vg = ctx.createGain();
      vg.gain.value = p.gain;
      osc.connect(vg).connect(out);
      osc.start(startTime);
      osc.stop(startTime + duration + 1.5);
    }

    const end = applyEnvelope(out, ctx, startTime, duration, 0.6 * velocity, {
      attack: 0.005,
      decay: 0.5,
      sustain: 0.0,
      release: 0.6,
    });
    return end;
  },
};

/** Marimba: warm, woody, rounded — quick mallet attack and natural decay. */
const marimba: Instrument = {
  id: "marimba",
  name: "Marimba",
  emoji: "🪵",
  gradient: "from-meadow-tangerine to-meadow-sun",
  play(ctx, destination, { startTime, duration, velocity, midi }) {
    const freq = midiToFreq(midi);
    const out = ctx.createGain();
    out.connect(destination);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    // A soft overtone an octave + fifth up gives marimba its woody color.
    const overtone = ctx.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.value = freq * 4;
    const overGain = ctx.createGain();
    overGain.gain.value = 0.12 * velocity;

    osc.connect(out);
    overtone.connect(overGain).connect(out);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 1);
    overtone.stop(startTime + duration + 1);

    const end = applyEnvelope(out, ctx, startTime, duration, 0.7 * velocity, {
      attack: 0.004,
      decay: 0.35,
      sustain: 0.0,
      release: 0.4,
    });
    return end;
  },
};

/** Synth: a friendly detuned saw lead through a moving low-pass filter. */
const synth: Instrument = {
  id: "synth",
  name: "Synth",
  emoji: "🛸",
  gradient: "from-meadow-mint to-meadow-sky",
  play(ctx, destination, { startTime, duration, velocity, midi }) {
    const freq = midiToFreq(midi);
    const out = ctx.createGain();

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(400, startTime);
    filter.frequency.exponentialRampToValueAtTime(3500, startTime + 0.12);
    filter.frequency.exponentialRampToValueAtTime(900, startTime + duration + 0.3);
    filter.Q.value = 6;
    filter.connect(out);
    out.connect(destination);

    // Two detuned saws = a fat, lively lead.
    for (const detune of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = freq;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.6);
    }

    const end = applyEnvelope(out, ctx, startTime, duration, 0.32 * velocity, {
      attack: 0.02,
      decay: 0.15,
      sustain: 0.7,
      release: 0.4,
    });
    return end;
  },
};

/** Bells / glockenspiel: shimmering additive sines with a long sparkle tail. */
const bells: Instrument = {
  id: "bells",
  name: "Bells",
  emoji: "🔔",
  gradient: "from-meadow-sky to-meadow-grape",
  play(ctx, destination, { startTime, duration, velocity, midi }) {
    const freq = midiToFreq(midi);
    const out = ctx.createGain();
    out.connect(destination);

    // Inharmonic partials give the metallic, glassy bell character.
    const partials = [
      { ratio: 1, gain: 1 },
      { ratio: 2.76, gain: 0.5 },
      { ratio: 5.4, gain: 0.25 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * p.ratio;
      const vg = ctx.createGain();
      vg.gain.value = p.gain;
      osc.connect(vg).connect(out);
      osc.start(startTime);
      osc.stop(startTime + duration + 2.5);
    }

    const end = applyEnvelope(out, ctx, startTime, duration, 0.45 * velocity, {
      attack: 0.002,
      decay: 1.2,
      sustain: 0.0,
      release: 1.4,
    });
    return end;
  },
};

export const INSTRUMENTS: Instrument[] = [musicBox, marimba, synth, bells];

export function getInstrument(id: string): Instrument {
  return INSTRUMENTS.find((i) => i.id === id) ?? musicBox;
}
