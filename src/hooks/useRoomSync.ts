'use client';
import { useEffect, useState } from 'react';
import type { Game } from '@/lib/lasergame/engine';
import { syncRoom, watchRoom } from '@/lib/lasergame/net';
import { applyRival, applySpectator, serialize } from '@/lib/lasergame/sync';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Synchronise le salon (joueur ou visiteur). `onStart` est appelé quand l'adversaire arrive. */
export function useRoomSync(game: Game, watchCode: string | undefined, onStart: (delayMs: number) => void) {
  const [error, setError] = useState('');

  useEffect(() => {
    const room = game.room;
    if (!room && !watchCode) return;
    let active = true;
    let announced = false;

    (async () => {
      while (active) {
        try {
          if (watchCode) {
            const snap = await watchRoom(watchCode);
            if (!active) return;
            applySpectator(game, snap.players);
          } else {
            const snap = await syncRoom(room!, serialize(game));
            if (!active) return;
            if (game.mode === 'online') {
              if (!announced && snap.startAt) { announced = true; onStart(Math.max(0, snap.startAt - snap.now - 2400)); }
              const rival = snap.players[1 - room!.slot];
              if (rival && rival.x !== undefined) applyRival(game, rival, 1 - room!.slot);
            }
            if (game.phase === 'end') {
              await syncRoom(room!, serialize(game)); // dernier envoi
              return;
            }
          }
          setError('');
        } catch (e) {
          if (active) setError(`Connexion : ${(e as Error).message}`);
        }
        await sleep(watchCode ? 300 : 220);
      }
    })();

    return () => { active = false; };
  }, [game, watchCode, onStart]);

  return error;
}
