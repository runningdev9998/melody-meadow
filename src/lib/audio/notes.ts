/**
 * Music theory helpers.
 *
 * Everything here works in MIDI note numbers internally (A4 = 69 = 440 Hz)
 * because that makes transposition and scale math trivial, then converts to
 * frequency only at the moment a voice is created.
 */

const A4_MIDI = 69;
const A4_HZ = 440;

/** Convert a MIDI note number to its frequency in Hz (equal temperament). */
export function midiToFreq(midi: number): number {
  return A4_HZ * Math.pow(2, (midi - A4_MIDI) / 12);
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** Convert a note name like "C4" or "F#5" to a MIDI number. */
export function noteToMidi(note: string): number {
  const match = /^([A-G]#?)(-?\d+)$/.exec(note.trim());
  if (!match) throw new Error(`Invalid note name: ${note}`);
  const [, name, octave] = match;
  const index = NOTE_NAMES.indexOf(name);
  return index + (parseInt(octave, 10) + 1) * 12;
}

/** Human-readable label for a MIDI note (e.g. 60 -> "C4"). */
export function midiToName(midi: number): string {
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

/**
 * Scale interval recipes (semitone offsets from the root).
 * The pentatonic scales are the secret sauce for a kids' game: every
 * combination of notes sounds pleasant, so a child can never play a
 * "wrong" sounding chord.
 */
export const SCALES = {
  majorPentatonic: [0, 2, 4, 7, 9],
  minorPentatonic: [0, 3, 5, 7, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
} as const;

export type ScaleName = keyof typeof SCALES;

/**
 * Build an ascending list of MIDI notes from a root, following a scale,
 * spanning a number of steps (wrapping across octaves automatically).
 */
export function buildScale(rootMidi: number, scale: ScaleName, steps: number): number[] {
  const intervals = SCALES[scale];
  const notes: number[] = [];
  for (let i = 0; i < steps; i++) {
    const octave = Math.floor(i / intervals.length);
    const interval = intervals[i % intervals.length];
    notes.push(rootMidi + octave * 12 + interval);
  }
  return notes;
}
