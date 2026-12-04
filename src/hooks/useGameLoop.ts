'use client';
import { useEffect, useState, type RefObject } from 'react';
import type { Game } from '@/lib/lasergame/engine';
import { draw } from '@/lib/lasergame/renderer';
import type { HudState } from '@/lib/lasergame/types';

/** Fait avancer et dessine la partie ; ne redessine React que si le HUD change. */
export function useGameLoop(game: Game, canvas: RefObject<HTMLCanvasElement | null>): HudState {
  const [hud, setHud] = useState<HudState>(() => game.hud());

  useEffect(() => {
    const g = canvas.current!.getContext('2d')!;
    const dark = Object.assign(document.createElement('canvas'), { width: 630, height: 630 });
    let last = performance.now();
    let previous = '';
    let id = requestAnimationFrame(function frame(now) {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      game.update(dt);
      draw(g, game, dt, dark);
      const next = game.hud();
      const key = JSON.stringify(next);
      if (key !== previous) { previous = key; setHud(next); }
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [game, canvas]);

  return hud;
}
