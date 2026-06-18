"use client";

import { useEffect, useRef } from "react";
import type { AudioEngine } from "@/lib/audio/AudioEngine";

/**
 * Draws a live, mirrored frequency-bar visualization from the engine's
 * AnalyserNode onto a canvas. Runs on requestAnimationFrame and cleans itself
 * up on unmount.
 */
export default function Visualizer({
  engine,
  className,
}: {
  engine: AudioEngine | null;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!engine) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const analyser = engine.analyser;
    const bins = analyser.frequencyBinCount;
    const data = new Uint8Array(bins);
    let raf = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      raf = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(data);

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      // Use the lower ~60% of the spectrum where the musical energy lives.
      const usable = Math.floor(bins * 0.55);
      const barCount = 40;
      const step = Math.floor(usable / barCount);
      const barWidth = w / barCount;

      for (let i = 0; i < barCount; i++) {
        let sum = 0;
        for (let j = 0; j < step; j++) sum += data[i * step + j];
        const value = sum / step / 255;
        const barHeight = Math.max(3, value * h * 0.92);

        const hue = 280 - (i / barCount) * 150; // grape -> mint sweep
        const grad = ctx.createLinearGradient(0, h, 0, h - barHeight);
        grad.addColorStop(0, `hsla(${hue}, 90%, 70%, 0.95)`);
        grad.addColorStop(1, `hsla(${hue}, 95%, 82%, 0.95)`);
        ctx.fillStyle = grad;

        const x = i * barWidth + barWidth * 0.15;
        const bw = barWidth * 0.7;
        roundRect(ctx, x, h - barHeight, bw, barHeight, bw / 2);
        ctx.fill();
      }
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [engine]);

  return <canvas ref={canvasRef} className={className} aria-hidden />;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
