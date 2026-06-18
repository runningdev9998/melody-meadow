"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import SceneBackground from "@/components/SceneBackground";
import Mascot from "@/components/Mascot";

const modes = [
  {
    href: "/play",
    title: "Free Play",
    blurb: "Tap the petals to make music. Switch your magic instrument!",
    emoji: "🌸",
    gradient: "from-meadow-berry to-meadow-grape",
  },
  {
    href: "/echo",
    title: "Echo Game",
    blurb: "Pip sings a tune. Can you sing it back? It gets trickier!",
    emoji: "🦜",
    gradient: "from-meadow-mint to-meadow-sky",
  },
];

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <SceneBackground />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="flex flex-col items-center text-center"
      >
        <Mascot mood="happy" size={170} />

        <h1 className="font-display mt-2 text-5xl font-extrabold text-meadow-grape drop-shadow-sm sm:text-6xl">
          Melody Meadow
        </h1>
        <p className="mt-3 max-w-md text-lg font-semibold text-slate-600">
          A musical playground where every tap sounds magical. 🎵
        </p>
      </motion.div>

      <div className="mt-10 grid w-full max-w-3xl gap-6 sm:grid-cols-2">
        {modes.map((mode, i) => (
          <motion.div
            key={mode.href}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.2 + i * 0.12, type: "spring", stiffness: 200, damping: 18 }}
          >
            <Link href={mode.href} className="group block no-select">
              <motion.div
                whileHover={{ y: -6 }}
                whileTap={{ y: 2, scale: 0.98 }}
                className={`relative overflow-hidden rounded-[2rem] bg-gradient-to-br ${mode.gradient} p-7 text-white shadow-toy`}
              >
                <div className="text-6xl">{mode.emoji}</div>
                <h2 className="font-display mt-3 text-3xl font-bold">{mode.title}</h2>
                <p className="mt-1 text-base font-semibold text-white/90">{mode.blurb}</p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/25 px-5 py-2 font-bold backdrop-blur-sm transition group-hover:bg-white/40">
                  Let&apos;s go! <span aria-hidden>→</span>
                </div>
                <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15" />
              </motion.div>
            </Link>
          </motion.div>
        ))}
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-10 text-sm font-semibold text-slate-500"
      >
        Built with Next.js · TypeScript · the Web Audio API
      </motion.p>
    </main>
  );
}
