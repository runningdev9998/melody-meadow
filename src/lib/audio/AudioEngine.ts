import { getInstrument, Instrument } from "./instruments";

/**
 * AudioEngine owns the single AudioContext and the master signal chain that
 * every note flows through:
 *
 *   instrument voice ─┬─► dry ───────────────┐
 *                     └─► reverb send ─► verb ┤
 *                                             ├─► master gain ─► limiter ─► analyser ─► speakers
 *
 * Centralising the chain means effects, level and metering are consistent
 * across every game mode, and we only ever create one AudioContext (browsers
 * cap how many you can have).
 */
export class AudioEngine {
  private static instance: AudioEngine | null = null;

  ctx: AudioContext;
  private masterGain: GainNode;
  private limiter: DynamicsCompressorNode;
  private dryGain: GainNode;
  private reverb: ConvolverNode;
  private reverbGain: GainNode;
  analyser: AnalyserNode;

  private constructor() {
    const Ctor: typeof AudioContext =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.9;

    // A gentle limiter keeps fast, layered playing from clipping or hurting ears.
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -6;
    this.limiter.knee.value = 6;
    this.limiter.ratio.value = 12;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.18;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.82;

    // Reverb send for a soft, spacious "in a magical meadow" ambience.
    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 1.0;
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = 0.25;
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this.buildImpulseResponse(2.2, 2.5);

    // Wire everything up.
    this.dryGain.connect(this.masterGain);
    this.reverbGain.connect(this.reverb).connect(this.masterGain);
    this.masterGain.connect(this.limiter);
    this.limiter.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  static get(): AudioEngine {
    if (!this.instance) this.instance = new AudioEngine();
    return this.instance;
  }

  /** Browsers start the context suspended; this must run inside a user gesture. */
  async resume(): Promise<void> {
    if (this.ctx.state !== "running") {
      await this.ctx.resume();
    }
  }

  get currentTime(): number {
    return this.ctx.currentTime;
  }

  setMasterVolume(value: number): void {
    this.masterGain.gain.setTargetAtTime(value, this.ctx.currentTime, 0.02);
  }

  setReverbAmount(value: number): void {
    this.reverbGain.gain.setTargetAtTime(value, this.ctx.currentTime, 0.05);
  }

  /**
   * Play a note through the given instrument. When `startTime` is omitted the
   * note plays immediately; otherwise it is scheduled precisely on the audio
   * clock (used by the sequencer).
   */
  play(
    instrumentOrId: Instrument | string,
    midi: number,
    opts: { startTime?: number; duration?: number; velocity?: number } = {},
  ): void {
    const instrument =
      typeof instrumentOrId === "string" ? getInstrument(instrumentOrId) : instrumentOrId;
    const startTime = opts.startTime ?? this.ctx.currentTime;
    const duration = opts.duration ?? 0.5;
    const velocity = opts.velocity ?? 0.9;

    // Each note feeds both the dry path and the reverb send.
    const voiceBus = this.ctx.createGain();
    voiceBus.connect(this.dryGain);
    voiceBus.connect(this.reverbGain);

    instrument.play(this.ctx, voiceBus, { startTime, duration, velocity, midi });
  }

  /**
   * Generate a synthetic impulse response (exponentially decaying noise) so we
   * get a real convolution reverb without shipping any audio files.
   */
  private buildImpulseResponse(seconds: number, decay: number): AudioBuffer {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }
}
