"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export default function TopBar({
  title,
  emoji,
  right,
}: {
  title: string;
  emoji?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="flex w-full items-center justify-between gap-3">
      <Link href="/" aria-label="Back to home" className="no-select">
        <motion.div
          whileHover={{ x: -3 }}
          whileTap={{ scale: 0.92 }}
          className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 font-bold text-meadow-grape shadow-toy-sm backdrop-blur"
        >
          <span aria-hidden className="text-xl">←</span>
          <span className="hidden sm:inline">Home</span>
        </motion.div>
      </Link>

      <h1 className="font-display flex items-center gap-2 text-2xl font-bold text-meadow-grape drop-shadow-sm sm:text-3xl">
        {emoji && <span aria-hidden>{emoji}</span>}
        {title}
      </h1>

      <div className="min-w-[88px] text-right">{right}</div>
    </header>
  );
}
