'use client';
import { useEffect } from 'react';
import type { Game } from '@/lib/lasergame/engine';
import type { Action } from '@/lib/lasergame/types';

// e.code = position physique : KeyW / KeyA correspondent à Z / Q sur un clavier AZERTY
const KEYS: Record<string, [number, Action]> = {
  KeyW: [0, 'up'], KeyA: [0, 'left'], KeyS: [0, 'down'], KeyD: [0, 'right'], Space: [0, 'fire'],
  ArrowUp: [1, 'up'], ArrowLeft: [1, 'left'], ArrowDown: [1, 'down'], ArrowRight: [1, 'right'], Enter: [1, 'fire'],
};

export function useControls(game: Game, onPause: () => void) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape') return onPause();
      const k = KEYS[e.code];
      if (!k || game.phase !== 'play') return;
      e.preventDefault();
      if (!e.repeat) game.press(...k);
    };
    const up = (e: KeyboardEvent) => { const k = KEYS[e.code]; if (k) game.release(...k); };
    const blur = () => game.held.clear();
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', blur);
    return () => {
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
      removeEventListener('blur', blur);
    };
  }, [game, onPause]);
}
