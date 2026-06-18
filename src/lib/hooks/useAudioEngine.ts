"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioEngine } from "@/lib/audio/AudioEngine";

/**
 * Lazily creates the single AudioEngine on the client and tracks whether the
 * AudioContext has been unlocked. Browsers require a user gesture before audio
 * can play, so we expose `unlock()` to call from the first tap/click.
 */
export function useAudioEngine() {
  const engineRef = useRef<AudioEngine | null>(null);
  const [ready, setReady] = useState(false);

  // AudioEngine touches `window`, so only construct it in the browser.
  if (typeof window !== "undefined" && !engineRef.current) {
    engineRef.current = AudioEngine.get();
  }

  const unlock = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    await engine.resume();
    setReady(engine.ctx.state === "running");
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (engine && engine.ctx.state === "running") setReady(true);
  }, []);

  return { engine: engineRef.current, ready, unlock };
}
