'use client';
import { useEffect, useRef } from 'react';
import type { Theme } from '@/lib/lasergame/themes';

/** Grille en perspective, étoiles et faisceaux laser. */
export default function Background({ theme }: { theme: Theme }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() }));
    let id = requestAnimationFrame(function frame(now) {
      const t = now / 1000;
      if (canvas.width !== innerWidth || canvas.height !== innerHeight) { canvas.width = innerWidth; canvas.height = innerHeight; }
      const { width: w, height: h } = canvas;
      g.clearRect(0, 0, w, h);
      g.strokeStyle = theme.b;
      g.globalAlpha = 0.18;
      for (let i = 0; i < 12; i++) {
        const k = ((i + t * 0.8) % 12) / 12, y = h * 0.62 + k * k * h * 0.4;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      }
      for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(w / 2 + i * 30, h * 0.62); g.lineTo(w / 2 + i * w * 0.18, h); g.stroke(); }
      g.fillStyle = theme.a;
      for (const s of stars) {
        g.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * s.z + s.x * 9));
        g.fillRect(s.x * w, ((s.y + t * 0.015 * s.z) % 1) * h, s.z * 2.4, s.z * 2.4);
      }
      g.globalAlpha = 0.5;
      for (let i = 0; i < 2; i++) {
        const x = (Math.sin(t * 0.4 + i * 3) * 0.5 + 0.5) * w;
        g.strokeStyle = i ? theme.a : theme.b;
        g.beginPath(); g.moveTo(i ? w : 0, 0); g.lineTo(x, h); g.stroke();
      }
      g.globalAlpha = 1;
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [theme]);

  return <canvas id="bg" ref={ref} aria-hidden />;
}
