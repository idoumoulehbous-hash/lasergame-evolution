
'use client';

import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useControls } from '@/hooks/useControls';
import { useGameLoop } from '@/hooks/useGameLoop';
import { initAudio, music, playSound, toggleMute } from '@/lib/lasergame/audio';
import type { Game } from '@/lib/lasergame/engine';
import { saveScore } from '@/lib/lasergame/net';
import type { EndResult } from '@/lib/lasergame/types';
import Hud from './Hud';
import TouchControls from './TouchControls';
import { Button } from './ui';

interface Props {
  game: Game;
  onMenu: () => void;
  onReplay: () => void;
  onBoard: () => void;
}

export default function GameScreen({ game, onMenu, onReplay, onBoard }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useAnimationControls();
  const [count, setCount] = useState<number | null>(null);
  const [counting, setCounting] = useState(game.phase === 'count');
  const [paused, setPaused] = useState(false);
  const [banner, setBanner] = useState<{ id: number; text: string } | null>(null);
  const [end, setEnd] = useState<EndResult | null>(null);
  const [note, setNote] = useState('');
  const [muted, setMuted] = useState(false);

  // Branche les événements du moteur.
  useEffect(() => {
    let bannerId = 0;

    game.events = {
      banner: (text) => setBanner({ id: ++bannerId, text }),
      shake: () => void stage.start({
        x: [0, -10, 9, -6, 4, 0],
        y: [0, 4, -5, -3, 3, 0],
        transition: { duration: 0.35 },
      }),
      sound: playSound,
      end: (result) => {
        music(false);
        setEnd(result);

        if (!result.entry) return;

        setNote('Enregistrement...');

        saveScore(game.mode, result.entry)
          .then((r) => setNote(r.persistent ? 'Score classé ✔' : ''))
          .catch(() => setNote('Serveur injoignable : score gardé sur cet appareil'));
      },
    };

    return () => {
      music(false);
      game.destroy();
    };
  }, [game, stage]);

  // Affiche temporairement les messages du jeu.
  useEffect(() => {
    if (!banner) return;

    const id = setTimeout(() => setBanner(null), 1300);
    return () => clearTimeout(id);
  }, [banner]);

  // Compte à rebours 3, 2, 1.
  useEffect(() => {
    if (!counting) return;

    let n = 3;
    let id: ReturnType<typeof setTimeout>;

    const tick = () => {
      if (n === 0) {
        setCounting(false);
        setCount(null);
        game.start();
        music(true, () => game.left < 30);
        game.banner('GO !');
        return;
      }

      setCount(n--);
      playSound('tick');
      id = setTimeout(tick, 800);
    };

    tick();

    return () => clearTimeout(id);
  }, [counting, game]);

  // Met le jeu en pause ou le reprend.
  const togglePause = useCallback(() => {
    if (game.togglePause()) {
      setPaused(game.phase === 'pause');
    }
  }, [game]);

  useControls(game, togglePause);

  const hud = useGameLoop(game, canvas);

  const overlayKey = end
    ? 'end'
    : paused
      ? 'pause'
      : count !== null
        ? 'count'
        : null;

  return (
    <div id="game" className="screen game-screen">
      <motion.header
        className="game-heading"
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 190, damping: 20 }}
      >
        <div className="game-heading-copy">
          <span className="game-eyebrow">
            LASERGAME EVOLUTION · MISSION ACTIVE
          </span>

          <h2>
            {game.mode === 'duo'
              ? 'Duel local'
              : game.mode === 'bots'
                ? 'Défi contre les bots'
                : 'Mission solo'}
          </h2>
        </div>

        <motion.span
          className={`game-live-pill${end ? ' game-finished' : ''}`}
          animate={end ? { scale: 1 } : { opacity: [1, 0.65, 1] }}
          transition={{ duration: 1.8, repeat: end ? 0 : Infinity }}
        >
          <i />
          {end
            ? 'MISSION TERMINÉE'
            : paused
              ? 'EN PAUSE'
              : counting
                ? 'PRÉPARATION'
                : 'EN COURS'}
        </motion.span>
      </motion.header>

      <Hud hud={hud} />

      <motion.div
        id="stage"
        className={hud.inverted ? 'invert' : ''}
        animate={stage}
      >
        <canvas id="cv" ref={canvas} width={630} height={630} />

        <AnimatePresence>
          {banner && (
            <motion.div
              key={banner.id}
              id="banner"
              initial={{ opacity: 0, scale: 2.2, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, y: -36 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              {banner.text}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {overlayKey && (
            <motion.div
              key={overlayKey}
              id="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {overlayKey === 'count' && (
                <motion.div
                  key={count}
                  className="count"
                  initial={{ scale: 2.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                >
                  {count}
                </motion.div>
              )}

              {overlayKey === 'pause' && (
                <>
                  <h2>PAUSE</h2>
                  <Button icon="play" tone="green" onClick={togglePause}>
                    Reprendre
                  </Button>
                </>
              )}

              {overlayKey === 'end' && end && (
                <>
                  <motion.h2
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', delay: 0.1 }}
                  >
                    {end.title}
                  </motion.h2>

                  <p>{end.detail}</p>
                  <p>{note}</p>

                  <Button icon="replay" tone="green" onClick={onReplay}>
                    Rejouer
                  </Button>

                  <Button icon="trophy" tone="gold" onClick={onBoard}>
                    Classements
                  </Button>

                  <Button icon="home" tone="violet" onClick={onMenu}>
                    Menu
                  </Button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <TouchControls game={game} />

      <div className="row">
        <Button
          icon={muted ? 'mute' : 'sound'}
          tone={muted ? 'red' : 'cyan'}
          onClick={() => {
            initAudio();
            setMuted(toggleMute());
          }}
        >
          Son : {muted ? 'non' : 'oui'}
        </Button>

        <Button icon="home" tone="violet" onClick={onMenu}>
          Menu
        </Button>
      </div>
    </div>
  );
}
