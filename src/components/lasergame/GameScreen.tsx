
'use client';

import { AnimatePresence, MotionConfig, motion, useAnimationControls } from 'framer-motion';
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

export default function GameScreen({
  game,
  onMenu,
  onReplay,
  onBoard,
}: Props) {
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

      shake: () =>
        void stage.start({
          x: [0, -10, 9, -6, 4, 0],
          y: [0, 4, -5, -3, 3, 0],
          transition: { duration: 0.35 },
        }),

      sound: playSound,

      end: (result) => {
        music(false);
        setEnd(result);

        if (!result.entry) return;

        setNote('Enregistrement de ton score...');

        saveScore(game.mode, result.entry)
          .then((r) => {
            setNote(
              r.persistent
                ? 'Score enregistré avec succès !'
                : 'Synchronisation indisponible.'
            );
          })
          .catch(() => {
            setNote('Serveur injoignable : score non synchronisé.');
          });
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

  const stats = end?.entry;

  const warning =
    note.includes('injoignable') ||
    note.includes('indisponible');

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
                <motion.div
                  className="end-card"
                  initial={{ opacity: 0, y: 35, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 180,
                    damping: 18,
                    delay: 0.1,
                  }}
                  style={{
                    width: 'min(92vw, 440px)',
                    maxHeight: '85vh',
                    overflowY: 'auto',
                    boxSizing: 'border-box',
                    padding: '24px',
                    borderRadius: '22px',
                    background:
                      'linear-gradient(145deg, #211d3b 0%, #111426 100%)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    boxShadow: '0 20px 70px rgba(0,0,0,0.55)',
                    color: '#fff',
                    textAlign: 'center',
                  }}
                >
                  {/* Trophée animé */}
                  <motion.div
                    initial={{ scale: 0, rotate: -25 }}
                    animate={{
                      scale: [0, 1.2, 1],
                      rotate: [-25, 8, 0],
                      y: [0, -7, 0],
                    }}
                    transition={{
                      duration: 0.8,
                      repeat: Infinity,
                      repeatDelay: 2.5,
                    }}
                    style={{
                      fontSize: '42px',
                      marginBottom: '8px',
                    }}
                  >
                    🏆
                  </motion.div>

                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      letterSpacing: '3px',
                      color: '#FFD76A',
                      marginBottom: '8px',
                    }}
                  >
                    MISSION TERMINÉE
                  </div>

                  <motion.h2
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    style={{
                      fontSize: 'clamp(20px, 5vw, 27px)',
                      lineHeight: 1.25,
                      margin: '0 0 8px',
                      color: '#fff',
                    }}
                  >
                    {end.title}
                  </motion.h2>

                  <p
                    style={{
                      color: '#B9B7D0',
                      fontSize: '13px',
                      margin: '0 0 20px',
                    }}
                  >
                    Voici le bilan de ta partie
                  </p>

                  {stats ? (
                    <>
                      {/* Score */}
                      <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.35, type: 'spring' }}
                        style={{
                          padding: '18px 12px',
                          borderRadius: '16px',
                          background:
                            'linear-gradient(135deg, rgba(255,215,106,0.16), rgba(255,170,55,0.06))',
                          border: '1px solid rgba(255,215,106,0.3)',
                          marginBottom: '14px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '11px',
                            letterSpacing: '2px',
                            color: '#E6D5A5',
                            fontWeight: 700,
                          }}
                        >
                          SCORE TOTAL
                        </div>

                        <motion.div
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.45 }}
                          style={{
                            fontSize: 'clamp(34px, 8vw, 46px)',
                            fontWeight: 900,
                            lineHeight: 1.3,
                            color: '#FFD76A',
                            textShadow: '0 0 22px rgba(255,215,106,0.2)',
                          }}
                        >
                          {stats.score.toLocaleString('fr-FR')}
                        </motion.div>

                        <div
                          style={{
                            fontSize: '12px',
                            color: '#D4C9A8',
                          }}
                        >
                          points
                        </div>
                      </motion.div>

                      {/* Statistiques animées */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                          gap: '9px',
                          marginBottom: '16px',
                        }}
                      >
                        {[
                          { icon: '🚪', value: stats.doors, label: 'Portes' },
                          { icon: '⚡', value: stats.clicks, label: 'Actions' },
                          { icon: '⏱️', value: `${stats.time} s`, label: 'Temps' },
                        ].map((item, index) => (
                          <motion.div
                            key={item.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              delay: 0.55 + index * 0.12,
                              type: 'spring',
                            }}
                            whileHover={{ scale: 1.06, y: -3 }}
                            style={{
                              background: 'rgba(255,255,255,0.07)',
                              border: '1px solid rgba(255,255,255,0.09)',
                              borderRadius: '13px',
                              padding: '12px 5px',
                            }}
                          >
                            <div style={{ fontSize: '19px' }}>
                              {item.icon}
                            </div>

                            <div
                              style={{
                                fontSize: '19px',
                                fontWeight: 800,
                                margin: '5px 0 2px',
                                color: '#fff',
                              }}
                            >
                              {item.value}
                            </div>

                            <div
                              style={{
                                fontSize: '10px',
                                color: '#AAA8C2',
                              }}
                            >
                              {item.label}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p
                      style={{
                        color: '#D0CDE0',
                        fontSize: '14px',
                        margin: '12px 0 20px',
                      }}
                    >
                      {end.detail}
                    </p>
                  )}

                  {/* Alerte animée : aucune mention de sauvegarde locale */}
                  <AnimatePresence mode="wait">
                    {note && (
                      <motion.div
                        key={note}
                        initial={{ opacity: 0, y: 25, scale: 0.85 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          boxShadow: [
                            '0 0 0 rgba(255,170,70,0)',
                            '0 0 22px rgba(255,170,70,0.16)',
                            '0 0 0 rgba(255,170,70,0)',
                          ],
                        }}
                        exit={{ opacity: 0, y: -12, scale: 0.9 }}
                        transition={{
                          type: 'spring',
                          stiffness: 220,
                          damping: 17,
                          boxShadow: {
                            duration: 2,
                            repeat: Infinity,
                          },
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '13px',
                          borderRadius: '13px',
                          marginBottom: '17px',
                          background: warning
                            ? 'rgba(255,165,70,0.12)'
                            : 'rgba(70,220,150,0.12)',
                          border: warning
                            ? '1px solid rgba(255,165,70,0.35)'
                            : '1px solid rgba(70,220,150,0.3)',
                          color: warning ? '#FFD09A' : '#A8F0C5',
                          fontSize: '12px',
                          textAlign: 'left',
                        }}
                      >
                        <motion.span
                          animate={
                            warning
                              ? {
                                  rotate: [0, -12, 12, -8, 0],
                                  scale: [1, 1.15, 1],
                                }
                              : { scale: [1, 1.25, 1] }
                          }
                          transition={{
                            duration: 1.5,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          style={{
                            fontSize: '21px',
                            flexShrink: 0,
                          }}
                        >
                          {warning ? '⚠️' : '✓'}
                        </motion.span>

                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.2 }}
                        >
                          {note}
                        </motion.span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Boutons */}
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    style={{
                      display: 'grid',
                      gap: '9px',
                    }}
                  >
                    <Button icon="replay" tone="green" onClick={onReplay}>
                      Rejouer
                    </Button>

                    <Button icon="trophy" tone="gold" onClick={onBoard}>
                      Classements
                    </Button>

                    <Button icon="home" tone="violet" onClick={onMenu}>
                      Retour au menu
                    </Button>
                  </motion.div>
                </motion.div>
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
