"use client";

import { motion } from "framer-motion";

/**
 * The decorative meadow scene used behind every screen: a sky gradient, a
 * gently pulsing sun, drifting clouds, and rolling hills. Purely cosmetic and
 * marked aria-hidden so screen readers skip it.
 */
export default function SceneBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-meadow-sky via-[#d9f4ff] to-[#eafbe7]" />

      {/* Sun */}
      <motion.div
        className="absolute -top-10 right-6 h-44 w-44 rounded-full bg-meadow-sun blur-[2px]"
        animate={{ scale: [1, 1.06, 1], opacity: [0.9, 1, 0.9] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        style={{ boxShadow: "0 0 120px 40px rgba(255,224,102,0.6)" }}
      />

      {/* Clouds */}
      {[
        { top: "12%", size: 120, dur: 38, delay: 0 },
        { top: "26%", size: 80, dur: 50, delay: 6 },
        { top: "8%", size: 64, dur: 60, delay: 12 },
      ].map((c, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ top: c.top }}
          initial={{ x: "-20vw" }}
          animate={{ x: "120vw" }}
          transition={{ duration: c.dur, delay: c.delay, repeat: Infinity, ease: "linear" }}
        >
          <Cloud size={c.size} />
        </motion.div>
      ))}

      {/* Hills */}
      <svg
        className="absolute bottom-0 left-0 w-full"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
      >
        <path
          fill="#8fe388"
          d="M0,224 C240,160 480,288 720,256 C960,224 1200,128 1440,192 L1440,320 L0,320 Z"
        />
        <path
          fill="#5ad1b0"
          opacity="0.85"
          d="M0,288 C240,224 480,320 720,288 C960,256 1200,224 1440,272 L1440,320 L0,320 Z"
        />
      </svg>
    </div>
  );
}

function Cloud({ size }: { size: number }) {
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 100 62" fill="white" opacity={0.9}>
      <ellipse cx="30" cy="40" rx="30" ry="20" />
      <ellipse cx="55" cy="32" rx="28" ry="24" />
      <ellipse cx="78" cy="42" rx="22" ry="18" />
    </svg>
  );
}
