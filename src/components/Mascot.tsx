"use client";

import { motion } from "framer-motion";

export type MascotMood = "idle" | "happy" | "listening" | "sad" | "cheer";

const moodToFace: Record<MascotMood, { eye: number; mouth: string }> = {
  idle: { eye: 1, mouth: "M40,66 Q50,72 60,66" },
  happy: { eye: 1, mouth: "M38,64 Q50,80 62,64" },
  cheer: { eye: 1.1, mouth: "M36,62 Q50,86 64,62" },
  listening: { eye: 1.25, mouth: "M44,68 Q50,72 56,68" },
  sad: { eye: 0.9, mouth: "M40,72 Q50,64 60,72" },
};

/**
 * "Pip" the songbird — the game's guide. Bobs gently, blinks, and changes
 * expression with the `mood` prop. `size` scales the whole character.
 */
export default function Mascot({
  mood = "idle",
  size = 160,
}: {
  mood?: MascotMood;
  size?: number;
}) {
  const face = moodToFace[mood];

  return (
    <motion.div
      style={{ width: size, height: size }}
      animate={
        mood === "cheer"
          ? { y: [0, -18, 0], rotate: [0, -6, 6, 0] }
          : { y: [0, -8, 0] }
      }
      transition={{
        duration: mood === "cheer" ? 0.6 : 3,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-lg">
        {/* body */}
        <ellipse cx="50" cy="58" rx="38" ry="36" fill="#9b7ede" />
        <ellipse cx="50" cy="64" rx="26" ry="26" fill="#d9c9ff" />
        {/* wings */}
        <motion.ellipse
          cx="16"
          cy="58"
          rx="10"
          ry="20"
          fill="#7d5fc6"
          style={{ originX: "16px", originY: "44px" }}
          animate={{ rotate: mood === "cheer" ? [0, -40, 0] : [0, -8, 0] }}
          transition={{ duration: mood === "cheer" ? 0.4 : 2.4, repeat: Infinity }}
        />
        <motion.ellipse
          cx="84"
          cy="58"
          rx="10"
          ry="20"
          fill="#7d5fc6"
          style={{ originX: "84px", originY: "44px" }}
          animate={{ rotate: mood === "cheer" ? [0, 40, 0] : [0, 8, 0] }}
          transition={{ duration: mood === "cheer" ? 0.4 : 2.4, repeat: Infinity }}
        />
        {/* tuft */}
        <path d="M50,18 Q46,6 56,8 Q52,14 58,18 Z" fill="#ffe066" />
        {/* eyes */}
        <g>
          <circle cx="40" cy="48" r="7" fill="white" />
          <circle cx="60" cy="48" r="7" fill="white" />
          <motion.circle
            cx="40"
            cy="48"
            r={3.4 * face.eye}
            fill="#3a2a5d"
            animate={{ scaleY: [1, 0.1, 1] }}
            transition={{ duration: 0.2, repeat: Infinity, repeatDelay: 3.2 }}
            style={{ originX: "40px", originY: "48px" }}
          />
          <motion.circle
            cx="60"
            cy="48"
            r={3.4 * face.eye}
            fill="#3a2a5d"
            animate={{ scaleY: [1, 0.1, 1] }}
            transition={{ duration: 0.2, repeat: Infinity, repeatDelay: 3.2 }}
            style={{ originX: "60px", originY: "48px" }}
          />
        </g>
        {/* beak */}
        <path d="M46,56 L54,56 L50,64 Z" fill="#ff9f45" />
        {/* mouth / expression */}
        <path d={face.mouth} stroke="#6b4fae" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* cheeks */}
        <circle cx="32" cy="58" r="4" fill="#ff7eb6" opacity="0.7" />
        <circle cx="68" cy="58" r="4" fill="#ff7eb6" opacity="0.7" />
      </svg>
    </motion.div>
  );
}
