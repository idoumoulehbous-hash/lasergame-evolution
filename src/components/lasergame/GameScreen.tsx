
'use client';

import {
  AnimatePresence,
  motion,
  useAnimationControls,
} from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useControls } from '@/hooks/useControls';
import { useGameLoop } from '@/hooks/useGameLoop';
import {
  initAudio,
  music,
  playSound,
  toggleMute,
} from '@/lib/lasergame/audio';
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

  // Événements du jeu.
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

  // Affichage temporaire des messages du jeu.
  useEffect(() => {
    if (!banner) return;

    const id = setTimeout(() => setBanner(null), 1300);
    return () => clearTimeout(id);
  }, [banner]);

  // Compte à rebours.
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

  // Pause et reprise.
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
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px',
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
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
                    width: 'min(94vw, 620px)',
                    minHeight: 'min(650px, calc(100dvh - 32px))',
                    boxSizing: 'border-box',
                    padding: 'clamp(18px, 3vw, 30px)',
                    borderRadius: '26px',
                    background:
                      'linear-gradient(145deg, #211d3b 0%, #111426 100%)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    boxShadow: '0 25px 80px rgba(0,0,0,0.65)',
                    color: '#fff',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: '8px',
                    overflow: 'hidden',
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
                      fontSize: 'clamp(32px, 5vw, 46px)',
                      marginBottom: '3px',
                    }}
                  >
                    🏆
                  </motion.div>

                  {/* Titre */}
                  <motion.div
                    initial={{ opacity: 0, letterSpacing: '8px' }}
                    animate={{ opacity: 1, letterSpacing: '3px' }}
                    transition={{ delay: 0.2 }}
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      color: '#FFD76A',
                      marginBottom: '4px',
                    }}
                  >
                    MISSION TERMINÉE
                  </motion.div>

                  <motion.h2
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 }}
                    style={{
                      fontSize: 'clamp(20px, 4vw, 29px)',
                      lineHeight: 1.25,
                      margin: '0 0 5px',
                      color: '#fff',
                    }}
                  >
                    {end.title}
                  </motion.h2>

                  <p
                    style={{
                      color: '#B9B7D0',
                      fontSize: '13px',
                      margin: '0 0 12px',
                    }}
                  >
                    Voici le bilan de ta partie
                  </p>

                  {stats ? (
                    <>
                      {/* Score principal */}
                      <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.35, type: 'spring' }}
                        style={{
                          padding: '16px 12px',
                          borderRadius: '18px',
                          background:
                            'linear-gradient(135deg, rgba(255,215,106,0.18), rgba(255,170,55,0.06))',
                          border: '1px solid rgba(255,215,106,0.3)',
                          marginBottom: '8px',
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
                            fontSize: 'clamp(38px, 7vw, 54px)',
                            fontWeight: 900,
                            lineHeight: 1.25,
                            color: '#FFD76A',
                            textShadow: '0 0 22px rgba(255,215,106,0.25)',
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

                      {/* Statistiques */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                          gap: '14px',
                          marginBottom: '10px',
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
                              borderRadius: '15px',
                              padding: '14px 5px',
                            }}
                          >
                            <div style={{ fontSize: '22px' }}>
                              {item.icon}
                            </div>

                            <div
                              style={{
                                fontSize: 'clamp(18px, 3vw, 23px)',
                                fontWeight: 800,
                                margin: '5px 0 3px',
                                color: '#fff',
                              }}
                            >
                              {item.value}
                            </div>

                            <div
                              style={{
                                fontSize: '11px',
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

                  {/* Alerte animée */}
                  <AnimatePresence mode="wait">
                    {note && (
                      <motion.div
                        key={note}
                        initial={{
                          opacity: 0,
                          y: 120,
                          scale: 0.65,
                          rotateX: 25,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          rotateX: 0,
                        }}
                        exit={{
                          opacity: 0,
                          y: -100,
                          scale: 0.75,
                          rotateX: -20,
                          filter: 'blur(8px)',
                        }}
                        transition={{
                          type: 'spring',
                          stiffness: 130,
                          damping: 15,
                          mass: 0.8,
                        }}
                        style={{
                          width: '100%',
                          boxSizing: 'border-box',
                          margin: '15px 0',
                          perspective: '800px',
                        }}
                      >
                        <motion.div
                          animate={{
                            boxShadow: warning
                              ? [
                                  '0 0 8px rgba(255,150,60,0.08)',
                                  '0 0 28px rgba(255,150,60,0.28)',
                                  '0 0 8px rgba(255,150,60,0.08)',
                                ]
                              : [
                                  '0 0 8px rgba(70,220,150,0.08)',
                                  '0 0 28px rgba(70,220,150,0.25)',
                                  '0 0 8px rgba(70,220,150,0.08)',
                                ],
                          }}
                          transition={{ duration: 2, repeat: Infinity }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '15px',
                            padding: '18px',
                            borderRadius: '18px',
                            background: warning
                              ? 'linear-gradient(120deg, #382719, #251B20)'
                              : 'linear-gradient(120deg, #153B32, #192D35)',
                            border: warning
                              ? '1px solid rgba(255,165,70,0.55)'
                              : '1px solid rgba(70,220,150,0.5)',
                            overflow: 'hidden',
                            position: 'relative',
                          }}
                        >
                          {/* Icône animée */}
                          <motion.div
                            initial={{ scale: 0, rotate: -90 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{
                              delay: 0.2,
                              type: 'spring',
                              stiffness: 220,
                            }}
                            style={{
                              width: '52px',
                              height: '52px',
                              flexShrink: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: '15px',
                              background: warning
                                ? 'rgba(255,165,70,0.16)'
                                : 'rgba(70,220,150,0.16)',
                              fontSize: '27px',
                            }}
                          >
                            <motion.span
                              animate={
                                warning
                                  ? { rotate: [0, -10, 10, -10, 0] }
                                  : { scale: [1, 1.2, 1] }
                              }
                              transition={{
                                duration: 1.4,
                                repeat: Infinity,
                              }}
                            >
                              {warning ? '⚠️' : '✓'}
                            </motion.span>
                          </motion.div>

                          {/* Texte organisé */}
                          <div
                            style={{
                              flex: 1,
                              minWidth: 0,
                              textAlign: 'left',
                            }}
                          >
                            <div
                              style={{
                                color: warning ? '#FFBC75' : '#83EAB5',
                                fontSize: '10px',
                                fontWeight: 900,
                                letterSpacing: '2px',
                                marginBottom: '5px',
                              }}
                            >
                              {warning
                                ? 'SYNCHRONISATION'
                                : 'ENREGISTREMENT'}
                            </div>

                            <motion.div
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.3 }}
                              style={{
                                color: warning ? '#FFE0BC' : '#C5FFE0',
                                fontSize: '14px',
                                fontWeight: 800,
                                lineHeight: 1.5,
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {note}
                            </motion.div>
                          </div>
                        </motion.div>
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
                      gridTemplateColumns: '1fr',
                      gap: '12px',
                      width: '100%',
                      marginTop: '8px',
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
