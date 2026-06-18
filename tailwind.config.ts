import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      colors: {
        meadow: {
          sky: "#bfe9ff",
          grass: "#8fe388",
          sun: "#ffe066",
          berry: "#ff7eb6",
          grape: "#9b7ede",
          tangerine: "#ff9f45",
          mint: "#5ad1b0",
        },
      },
      boxShadow: {
        toy: "0 10px 0 0 rgba(0,0,0,0.12)",
        "toy-sm": "0 6px 0 0 rgba(0,0,0,0.12)",
        glow: "0 0 40px 0 rgba(255,255,255,0.65)",
      },
      keyframes: {
        floaty: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-12px)" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
        pop: {
          "0%": { transform: "scale(0.6)", opacity: "0" },
          "70%": { transform: "scale(1.1)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        floaty: "floaty 4s ease-in-out infinite",
        wiggle: "wiggle 1.2s ease-in-out infinite",
        pop: "pop 0.4s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
