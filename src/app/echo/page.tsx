"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import SceneBackground from "@/components/SceneBackground";
import TopBar from "@/components/TopBar";
import Mascot, { MascotMood } from "@/components/Mascot";
import { useAudioEngine } from "@/lib/hooks/useAudioEngine";
import { Sequencer, SequenceStep } from "@/lib/audio/Sequencer";
import { buildScale, noteToMidi } from "@/lib/audio/notes";

// Four friendly pads, each a note of a pentatonic chord so the tunes are sweet.
const PADS = [
  { midi: buildScale(noteToMidi("C4"), "majorPentatonic", 4)[0], emoji: "🐸", gradient: "from-meadow-grass to-[#5fcf55]", glow: "#8fe388" },
  { midi: buildScale(noteToMidi("C4"), "majorPentatonic", 4)[1], emoji: "🐤", gradient: "from-meadow-sun to-[#ffcf1a]", glow: "#ffe066" },
  { midi: buildScale(noteToMidi("C4"), "majorPentatonic", 4)[2], emoji: "🦋", gradient: "from-meadow-berry to-[#d65f9e]", glow: "#ff7eb6" },
  { midi: buildScale(noteToMidi("C4"), "majorPentatonic", 4)[3], emoji: "🐠", gradient: "from-meadow-sky to-[#2f9bff]", glow: "#5fb8ff" },
];

const INSTRUMENT_ID = "musicBox";
const START_LENGTH = 2;
const MAX_LIVES = 3;

type Phase = "idle" | "watch" | "input" | "levelup" | "gameover";

export default function EchoPage() {
  const { engine, unlock } = useAudioEngine();
  const sequencerRef = useRef<Sequencer | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [mood, setMood] = useState<MascotMood>("idle");

  if (engine && !sequencerRef.current) {
    sequencerRef.current = new Sequencer(engine);
  }

  const flashPad = useCallback(
    (pad: number, ms = 280) => {
      setLitPad(pad);
      window.setTimeout(() => setLitPad((p) => (p === pad ? null : p)), ms);
    },
    [],
  );

  const playSequence = useCallback(
    (seq: number[]) => {
      const seq2 = seq;
      const sequencer = sequencerRef.current;
      if (!engine || !sequencer) return;
      setPhase("watch");
      setMood("listening");

      const steps: SequenceStep[] = seq2.map((pad) => ({
        midi: PADS[pad].midi,
        beats: 1,
        instrumentId: INSTRUMENT_ID,
        velocity: 0.9,
        meta: pad,
      }));

      sequencer.setTempo(120);
      sequencer.play(steps, {
        onStep: (step) => flashPad(step.meta as number, 300),
        onDone: () => {
          setInputIndex(0);
          setPhase("input");
          setMood("idle");
        },
      });
    },
    [engine, flashPad],
  );

  const startGame = useCallback(() => {
    void unlock();
    const seq = Array.from({ length: START_LENGTH }, () => Math.floor(Math.random() * PADS.length));
    setLevel(1);
    setScore(0);
    setLives(MAX_LIVES);
    setSequence(seq);
    // Give the audio context a beat to spin up before the first note.
    window.setTimeout(() => playSequence(seq), 350);
  }, [playSequence, unlock]);

  const replaySequence = useCallback(() => {
    if (sequence.length) playSequence(sequence);
  }, [sequence, playSequence]);

  const nextLevel = useCallback(() => {
    const seq = [...sequence, Math.floor(Math.random() * PADS.length)];
    setSequence(seq);
    setLevel((l) => l + 1);
    window.setTimeout(() => playSequence(seq), 700);
  }, [sequence, playSequence]);

  const handlePadPress = useCallback(
    (pad: number) => {
      if (!engine) return;
      void unlock();

      if (phase !== "input") {
        // Outside a turn, pads are still playful but don't score.
        engine.play(INSTRUMENT_ID, PADS[pad].midi, { duration: 0.5 });
        flashPad(pad, 180);
        return;
      }

      engine.play(INSTRUMENT_ID, PADS[pad].midi, { duration: 0.5 });
      flashPad(pad, 180);

      const expected = sequence[inputIndex];
      if (pad === expected) {
        const nextIdx = inputIndex + 1;
        setInputIndex(nextIdx);
        if (nextIdx >= sequence.length) {
          // Completed the whole tune!
          setScore((s) => s + sequence.length * 10);
          setPhase("levelup");
          setMood("cheer");
          window.setTimeout(() => {
            setMood("idle");
            nextLevel();
          }, 1400);
        }
      } else {
        // Wrong note.
        const remaining = lives - 1;
        setLives(remaining);
        setMood("sad");
        if (remaining <= 0) {
          window.setTimeout(() => setPhase("gameover"), 700);
        } else {
          setPhase("watch");
          window.setTimeout(() => {
            setMood("idle");
            replaySequence();
          }, 1000);
        }
      }
    },
    [engine, phase, sequence, inputIndex, lives, unlock, flashPad, nextLevel, replaySequence],
  );

  // Cleanup sequencer on unmount.
  useEffect(() => {
    return () => sequencerRef.current?.stop();
  }, []);

  const statusText: Record<Phase, string> = {
    idle: "Press start and listen to Pip's tune!",
    watch: "Listen carefully… 🎧",
    input: `Your turn! Tap ${sequence.length} in a row.`,
    levelup: "Wonderful! Here comes a longer one! 🌟",
    gameover: "Great singing! Want to try again?",
  };

  return (
    <main className="relative flex min-h-screen flex-col px-4 py-5 sm:px-6">
      <SceneBackground />
      <TopBar
        title="Echo Game"
        emoji="🦜"
        right={
          <div className="flex items-center justify-end gap-1 text-lg" aria-label={`${lives} lives left`}>
            {Array.from({ length: MAX_LIVES }).map((_, i) => (
              <span key={i} className={i < lives ? "" : "opacity-25 grayscale"}>
                ❤️
              </span>
            ))}
          </div>
        }
      />

      {/* Scoreboard */}
      <div className="mx-auto mt-4 flex items-center gap-3">
        <Stat label="Level" value={level} />
        <Stat label="Score" value={score} />
      </div>

      {/* Mascot + status */}
      <div className="mt-2 flex flex-col items-center">
        <Mascot mood={mood} size={130} />
        <AnimatePresence mode="wait">
          <motion.p
            key={phase + statusText[phase]}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="font-display mt-1 text-center text-xl font-bold text-meadow-grape"
          >
            {statusText[phase]}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Pads */}
      <div className="mx-auto mt-5 grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4">
        {PADS.map((pad, i) => {
          const lit = litPad === i;
          return (
            <motion.button
              key={i}
              onPointerDown={(e) => {
                e.preventDefault();
                handlePadPress(i);
              }}
              disabled={phase === "watch"}
              animate={
                lit
                  ? { scale: 1.04, boxShadow: `0 0 50px 8px ${pad.glow}` }
                  : { scale: 1, boxShadow: "0 10px 0 0 rgba(0,0,0,0.12)" }
              }
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className={`no-select flex aspect-square items-center justify-center rounded-[2rem] bg-gradient-to-br ${pad.gradient} text-6xl ${
                lit ? "brightness-110" : "brightness-95"
              } ${phase === "watch" ? "cursor-default" : "cursor-pointer"}`}
            >
              <motion.span animate={lit ? { scale: 1.25, rotate: [0, -8, 8, 0] } : { scale: 1 }}>
                {pad.emoji}
              </motion.span>
            </motion.button>
          );
        })}
      </div>

      {/* Controls */}
      <div className="mx-auto mt-6 mb-2 flex items-center gap-3">
        {phase === "idle" && <BigButton onClick={startGame}>▶ Start</BigButton>}
        {phase === "input" && (
          <BigButton variant="ghost" onClick={replaySequence}>
            🔁 Hear it again
          </BigButton>
        )}
        {phase === "gameover" && <BigButton onClick={startGame}>↺ Play again</BigButton>}
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-[92px] flex-col items-center rounded-2xl bg-white/80 px-4 py-2 shadow-toy-sm backdrop-blur">
      <span className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</span>
      <motion.span
        key={value}
        initial={{ scale: 1.4 }}
        animate={{ scale: 1 }}
        className="font-display text-2xl font-extrabold text-meadow-grape"
      >
        {value}
      </motion.span>
    </div>
  );
}

function BigButton({
  children,
  onClick,
  variant = "solid",
}: {
  children: React.ReactNode;
  onClick: () => void;
  variant?: "solid" | "ghost";
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95, y: 2 }}
      whileHover={{ y: -3 }}
      onClick={onClick}
      className={`font-display rounded-full px-8 py-3 text-xl font-bold shadow-toy ${
        variant === "solid"
          ? "bg-gradient-to-br from-meadow-berry to-meadow-grape text-white"
          : "bg-white/85 text-meadow-grape"
      }`}
    >
      {children}
    </motion.button>
  );
}
