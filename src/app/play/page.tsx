"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import SceneBackground from "@/components/SceneBackground";
import TopBar from "@/components/TopBar";
import Visualizer from "@/components/Visualizer";
import { useAudioEngine } from "@/lib/hooks/useAudioEngine";
import { INSTRUMENTS } from "@/lib/audio/instruments";
import { buildScale, midiToName, noteToMidi } from "@/lib/audio/notes";

// 8 pads of a C major pentatonic scale — so any combination sounds lovely.
const SCALE_NOTES = buildScale(noteToMidi("C4"), "majorPentatonic", 8);

const PAD_COLORS = [
  "from-[#ff7eb6] to-[#ff5fa2]",
  "from-[#ff9f45] to-[#ff7d1a]",
  "from-[#ffe066] to-[#ffcf1a]",
  "from-[#8fe388] to-[#5fcf55]",
  "from-[#5ad1b0] to-[#2bbf99]",
  "from-[#5fb8ff] to-[#2f9bff]",
  "from-[#9b7ede] to-[#7d5fc6]",
  "from-[#ff7eb6] to-[#d65f9e]",
];

// Number-row keys let you "play" on a desktop keyboard — great for demos.
const KEY_MAP = ["1", "2", "3", "4", "5", "6", "7", "8"];

interface Ripple {
  id: number;
  pad: number;
}

export default function PlayPage() {
  const { engine, ready, unlock } = useAudioEngine();
  const [instrumentId, setInstrumentId] = useState(INSTRUMENTS[0].id);
  const [activePads, setActivePads] = useState<Set<number>>(new Set());
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [sparkle, setSparkle] = useState(true);

  const instrument = useMemo(
    () => INSTRUMENTS.find((i) => i.id === instrumentId) ?? INSTRUMENTS[0],
    [instrumentId],
  );

  // Reverb "sparkle" toggle.
  useEffect(() => {
    engine?.setReverbAmount(sparkle ? 0.3 : 0.04);
  }, [engine, sparkle]);

  const hitPad = useCallback(
    (padIndex: number) => {
      if (!engine) return;
      void unlock();
      engine.play(instrument, SCALE_NOTES[padIndex], { duration: 0.6, velocity: 0.9 });

      setActivePads((prev) => new Set(prev).add(padIndex));
      const rid = Date.now() + Math.random();
      setRipples((r) => [...r, { id: rid, pad: padIndex }]);
      window.setTimeout(() => {
        setActivePads((prev) => {
          const next = new Set(prev);
          next.delete(padIndex);
          return next;
        });
      }, 180);
      window.setTimeout(() => {
        setRipples((r) => r.filter((x) => x.id !== rid));
      }, 650);
    },
    [engine, instrument, unlock],
  );

  // Keyboard support.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const idx = KEY_MAP.indexOf(e.key);
      if (idx >= 0) hitPad(idx);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hitPad]);

  return (
    <main className="relative flex min-h-screen flex-col px-4 py-5 sm:px-6">
      <SceneBackground />
      <TopBar
        title="Free Play"
        emoji="🌸"
        right={
          <button
            onClick={() => setSparkle((s) => !s)}
            className={`rounded-full px-3 py-2 text-sm font-bold shadow-toy-sm transition ${
              sparkle ? "bg-meadow-grape text-white" : "bg-white/80 text-meadow-grape"
            }`}
          >
            {sparkle ? "✨ Sparkle On" : "Sparkle Off"}
          </button>
        }
      />

      {/* Instrument picker */}
      <div className="mx-auto mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {INSTRUMENTS.map((inst) => {
          const selected = inst.id === instrumentId;
          return (
            <motion.button
              key={inst.id}
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                setInstrumentId(inst.id);
                void unlock();
              }}
              className={`flex items-center gap-2 rounded-full px-4 py-2.5 font-bold shadow-toy-sm transition ${
                selected
                  ? `bg-gradient-to-br ${inst.gradient} text-white scale-105`
                  : "bg-white/85 text-slate-600"
              }`}
            >
              <span className="text-xl" aria-hidden>
                {inst.emoji}
              </span>
              {inst.name}
            </motion.button>
          );
        })}
      </div>

      {/* Pads */}
      <div className="mx-auto mt-6 grid w-full max-w-3xl flex-1 grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {SCALE_NOTES.map((midi, i) => {
          const isActive = activePads.has(i);
          return (
            <motion.button
              key={i}
              onPointerDown={(e) => {
                e.preventDefault();
                hitPad(i);
              }}
              animate={isActive ? { scale: 0.94, y: 4 } : { scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 20 }}
              className={`no-select relative flex min-h-[96px] flex-col items-center justify-center overflow-hidden rounded-[1.6rem] bg-gradient-to-br ${PAD_COLORS[i]} text-white shadow-toy`}
              aria-label={`Play note ${midiToName(midi)}`}
            >
              <span
                className={`text-3xl transition-transform ${isActive ? "scale-125" : ""}`}
                aria-hidden
              >
                {instrument.emoji}
              </span>
              <span className="mt-1 text-sm font-bold text-white/80">{midiToName(midi)}</span>
              <span className="absolute bottom-1.5 right-2.5 text-xs font-bold text-white/50">
                {KEY_MAP[i]}
              </span>

              <AnimatePresence>
                {ripples
                  .filter((r) => r.pad === i)
                  .map((r) => (
                    <motion.span
                      key={r.id}
                      initial={{ scale: 0, opacity: 0.6 }}
                      animate={{ scale: 3, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="pointer-events-none absolute h-20 w-20 rounded-full bg-white"
                    />
                  ))}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      {/* Visualizer */}
      <div className="mx-auto mt-5 w-full max-w-3xl">
        <div className="relative h-24 overflow-hidden rounded-3xl bg-white/55 p-2 shadow-toy-sm backdrop-blur">
          <Visualizer engine={engine} className="h-full w-full" />
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-meadow-grape">
              Tap any petal to wake the music! 🎵
            </div>
          )}
        </div>
        <p className="mt-2 text-center text-xs font-semibold text-slate-500">
          Tip: use number keys <span className="font-bold">1–8</span> to play too.
        </p>
      </div>
    </main>
  );
}
