import { AudioEngine } from "./AudioEngine";

export interface SequenceStep {
  midi: number;
  /** Duration of this step in beats. */
  beats: number;
  instrumentId: string;
  velocity?: number;
  /** Optional payload so the UI can react (e.g. which pad lit up). */
  meta?: unknown;
}

/**
 * A precise melody player built on the well-known Web Audio "lookahead
 * scheduler" pattern (Chris Wilson's "A Tale of Two Clocks").
 *
 * A coarse JS timer wakes up frequently and schedules any notes whose start
 * time falls within a short lookahead window directly on the *audio* clock.
 * The audio clock — not setTimeout — decides exactly when sound happens, so
 * playback stays rock-solid even when the main thread is busy animating.
 *
 * A `onStep` callback fires (also clock-aligned via requestAnimationFrame
 * polling) so the visuals can light up in time with the sound.
 */
export class Sequencer {
  private engine: AudioEngine;
  private steps: SequenceStep[] = [];
  private tempo = 110; // BPM
  private lookaheadMs = 25;
  private scheduleAheadTime = 0.12; // seconds

  private timer: ReturnType<typeof setInterval> | null = null;
  private nextStepIndex = 0;
  private nextNoteTime = 0;

  private onStep?: (step: SequenceStep, index: number, when: number) => void;
  private onDone?: () => void;
  private pendingVisuals: { time: number; step: SequenceStep; index: number }[] = [];
  private rafId: number | null = null;

  constructor(engine: AudioEngine) {
    this.engine = engine;
  }

  setTempo(bpm: number): void {
    this.tempo = bpm;
  }

  private get secondsPerBeat(): number {
    return 60 / this.tempo;
  }

  /** Play a sequence once. Resolves when the last note has started. */
  play(
    steps: SequenceStep[],
    callbacks: {
      onStep?: (step: SequenceStep, index: number, when: number) => void;
      onDone?: () => void;
    } = {},
  ): void {
    this.stop();
    this.steps = steps;
    this.onStep = callbacks.onStep;
    this.onDone = callbacks.onDone;
    this.nextStepIndex = 0;
    // Small offset so the very first note isn't scheduled in the past.
    this.nextNoteTime = this.engine.currentTime + 0.08;

    this.timer = setInterval(() => this.tick(), this.lookaheadMs);
    this.drainVisuals();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.pendingVisuals = [];
  }

  private tick(): void {
    while (
      this.nextStepIndex < this.steps.length &&
      this.nextNoteTime < this.engine.currentTime + this.scheduleAheadTime
    ) {
      const step = this.steps[this.nextStepIndex];
      const duration = step.beats * this.secondsPerBeat;

      this.engine.play(step.instrumentId, step.midi, {
        startTime: this.nextNoteTime,
        // Leave a touch of space between notes so they feel articulated.
        duration: duration * 0.9,
        velocity: step.velocity ?? 0.9,
      });

      this.pendingVisuals.push({
        time: this.nextNoteTime,
        step,
        index: this.nextStepIndex,
      });

      this.nextNoteTime += duration;
      this.nextStepIndex += 1;
    }

    if (this.nextStepIndex >= this.steps.length) {
      // All notes scheduled; stop the JS timer but let the tail of audio +
      // visuals finish, then fire onDone.
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      const lastEnd = this.nextNoteTime;
      const checkDone = () => {
        if (this.engine.currentTime >= lastEnd) {
          this.onDone?.();
        } else {
          setTimeout(checkDone, 30);
        }
      };
      checkDone();
    }
  }

  /**
   * Fire `onStep` exactly when each scheduled note's audio time arrives, so the
   * UI animation is locked to the sound rather than to the JS timer.
   */
  private drainVisuals(): void {
    const loop = () => {
      const now = this.engine.currentTime;
      while (this.pendingVisuals.length && this.pendingVisuals[0].time <= now) {
        const v = this.pendingVisuals.shift()!;
        this.onStep?.(v.step, v.index, v.time);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }
}
