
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

interface VictoryData {
  title: string;
  score: number;
  doors: number;
  clicks: number;
  time: number;
}

interface Props {
  game: Game;
  onMenu: () => void;
  onReplay: () => void;
  onBoard: () => void;
  onVictory: (result: VictoryData) => void;
}

export default function GameScreen({
  game,
  onMenu,
  onReplay,
  onBoard,
  onVictory,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useAnimationControls();

  const [count, setCount] = useState<number | null>(null);
  const [counting, setCounting] = useState(game.phase === 'count');
  const [paused, setPaused] = useState(false);
  const [banner, setBanner] = useState<{ id: number; text: string } | null>(null);
  const [end, setEnd] = useState<EndResult | null>(null);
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

      // Fin de partie.
      end: (result) => {
        music(false);
        setEnd(result);
        setPaused(false);

        if (!result.entry) return;

        onVictory({
          title: result.title,
          score: result.entry.score,
          doors: result.entry.doors,
          clicks: result.entry.clicks,
          time: result.entry.time,
        });

        // Enregistrement du score.
        saveScore(game.mode, result.entry).catch(() => {});
      },
    };

    return () => {
      music(false);
      game.destroy();
    };
  }, [game, stage, onVictory]);

  // Affichage temporaire des messages.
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

  // Important : la fin de partie n'est plus affichée dans le terrain.
  // Seuls le compte à rebours et la pause restent dans le stage.
  const overlayKey = paused
    ? 'pause'
    : count !== null
      ? 'count'
      : null;

  const stats = end?.entry;

  return (
    <div id="game" className="screen game-screen">
      <motion.header
        className="game-heading"
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          type: 'spring',
          stiffness: 190,
          damping: 20,
        }}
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
          animate={
            end
              ? { scale: 1 }
              : { opacity: [1, 0.65, 1] }
          }
          transition={{
            duration: 1.8,
            repeat: end ? 0 : Infinity,
          }}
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

      {/* Terrain de jeu */}
      <motion.div
        id="stage"
        className={hud.inverted ? 'invert' : ''}
        animate={stage}
      >
        <canvas
          id="cv"
          ref={canvas}
          width={630}
          height={630}
        />

        {/* Messages temporaires */}
        <AnimatePresence>
          {banner && !end && (
            <motion.div
              key={banner.id}
              id="banner"
              initial={{
                opacity: 0,
                scale: 2.2,
                rotate: -6,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                rotate: 0,
              }}
              exit={{
                opacity: 0,
                y: -36,
              }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 18,
              }}
            >
              {banner.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pause et compte à rebours uniquement */}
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
              }}
            >
              {overlayKey === 'count' && (
                <motion.div
                  key={count}
                  className="count"
                  initial={{
                    scale: 2.6,
                    opacity: 0,
                  }}
                  animate={{
                    scale: 1,
                    opacity: 1,
                  }}
                >
                  {count}
                </motion.div>
              )}

              {overlayKey === 'pause' && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '20px',
                  }}
                >
                  <h2>PAUSE</h2>

                  <Button
                    icon="play"
                    tone="green"
                    onClick={togglePause}
                  >
                    Reprendre
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Contrôles */}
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

        <Button
          icon="home"
          tone="violet"
          onClick={onMenu}
        >
          Menu
        </Button>
      </div>

      {/* GRAND ÉCRAN DE VICTOIRE PLEIN ÉCRAN */}
      <AnimatePresence>
        {end && (
          <motion.div
            key="victory-fullscreen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 99999,
              width: '100%',
              height: '100%',
              minHeight: '100dvh',
              overflowY: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              boxSizing: 'border-box',
              background:
                'radial-gradient(circle at 50% 20%, rgba(100,65,180,0.35), transparent 45%), rgba(5,7,20,0.97)',
              backdropFilter: 'blur(16px)',
            }}
          >
            {/* Lumières décoratives */}
            <motion.div
              animate={{
                scale: [1, 1.25, 1],
                opacity: [0.25, 0.5, 0.25],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
              }}
              style={{
                position: 'fixed',
                width: 'min(70vw, 600px)',
                height: 'min(70vw, 600px)',
                borderRadius: '50%',
                background:
                  'radial-gradient(circle, rgba(255,190,60,0.16), transparent 70%)',
                pointerEvents: 'none',
              }}
            />

            <motion.div
              className="end-card"
              initial={{
                opacity: 0,
                y: 70,
                scale: 0.75,
                rotateX: 12,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                rotateX: 0,
              }}
              transition={{
                type: 'spring',
                stiffness: 130,
                damping: 17,
                delay: 0.1,
              }}
              style={{
                position: 'relative',
                zIndex: 1,
                width: 'min(100%, 760px)',
                maxHeight: 'calc(100dvh - 40px)',
                overflowY: 'auto',
                boxSizing: 'border-box',
                padding: 'clamp(22px, 5vw, 48px)',
                borderRadius: '30px',
                background:
                  'linear-gradient(145deg, #292044 0%, #17172d 55%, #101426 100%)',
                border: '1px solid rgba(255,255,255,0.2)',
                boxShadow:
                  '0 30px 100px rgba(0,0,0,0.75), 0 0 50px rgba(255,190,60,0.1)',
                color: '#fff',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '15px',
              }}
            >
              {/* Trophée animé */}
              <motion.div
                initial={{
                  scale: 0,
                  rotate: -35,
                }}
                animate={{
                  scale: [0, 1.25, 1],
                  rotate: [-35, 12, 0],
                  y: [0, -12, 0],
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  repeatDelay: 2,
                }}
                style={{
                  fontSize: 'clamp(65px, 12vw, 100px)',
                  lineHeight: 1.2,
                  filter:
                    'drop-shadow(0 0 25px rgba(255,200,50,0.45))',
                }}
              >
                🏆
              </motion.div>

              <motion.div
                initial={{
                  opacity: 0,
                  letterSpacing: '12px',
                }}
                animate={{
                  opacity: 1,
                  letterSpacing: '4px',
                }}
                transition={{ delay: 0.3 }}
                style={{
                  fontSize: 'clamp(12px, 2vw, 15px)',
                  fontWeight: 900,
                  color: '#FFD76A',
                }}
              >
                MISSION TERMINÉE
              </motion.div>

              <motion.h1
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{ delay: 0.4 }}
                style={{
                  fontSize: 'clamp(25px, 5vw, 42px)',
                  lineHeight: 1.2,
                  fontWeight: 900,
                  margin: 0,
                  color: '#fff',
                  textShadow:
                    '0 0 25px rgba(255,255,255,0.15)',
                }}
              >
                {end.title}
              </motion.h1>

              <p
                style={{
                  color: '#BDB9D3',
                  fontSize: 'clamp(14px, 2vw, 17px)',
                  margin: '0 0 5px',
                }}
              >
                Félicitations ! Voici le bilan de ta mission.
              </p>

              {stats ? (
                <>
                  {/* Score */}
                  <motion.div
                    initial={{
                      opacity: 0,
                      scale: 0.7,
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                    }}
                    transition={{
                      delay: 0.55,
                      type: 'spring',
                    }}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '22px 15px',
                      borderRadius: '22px',
                      background:
                        'linear-gradient(135deg, rgba(255,215,106,0.2), rgba(255,170,55,0.06))',
                      border:
                        '1px solid rgba(255,215,106,0.4)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '13px',
                        letterSpacing: '3px',
                        color: '#E6D5A5',
                        fontWeight: 800,
                      }}
                    >
                      SCORE TOTAL
                    </div>

                    <motion.div
                      initial={{
                        opacity: 0,
                        y: 15,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{ delay: 0.7 }}
                      style={{
                        fontSize: 'clamp(48px, 9vw, 76px)',
                        fontWeight: 1000,
                        lineHeight: 1.2,
                        color: '#FFD76A',
                        textShadow:
                          '0 0 30px rgba(255,215,106,0.3)',
                      }}
                    >
                      {stats.score.toLocaleString('fr-FR')}
                    </motion.div>

                    <div
                      style={{
                        fontSize: '14px',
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
                      gridTemplateColumns:
                        'repeat(3, minmax(0, 1fr))',
                      gap: 'clamp(8px, 2vw, 16px)',
                      width: '100%',
                    }}
                  >
                    {[
                      {
                        icon: '🚪',
                        value: stats.doors,
                        label: 'Portes',
                      },
                      {
                        icon: '⚡',
                        value: stats.clicks,
                        label: 'Actions',
                      },
                      {
                        icon: '⏱️',
                        value: `${stats.time} s`,
                        label: 'Temps',
                      },
                    ].map((item, index) => (
                      <motion.div
                        key={item.label}
                        initial={{
                          opacity: 0,
                          y: 25,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        transition={{
                          delay: 0.8 + index * 0.15,
                          type: 'spring',
                        }}
                        style={{
                          background:
                            'rgba(255,255,255,0.08)',
                          border:
                            '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '18px',
                          padding: 'clamp(12px, 3vw, 22px) 5px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 'clamp(25px, 5vw, 34px)',
                          }}
                        >
                          {item.icon}
                        </div>

                        <div
                          style={{
                            fontSize: 'clamp(20px, 4vw, 30px)',
                            fontWeight: 900,
                            margin: '8px 0 4px',
                            color: '#fff',
                          }}
                        >
                          {item.value}
                        </div>

                        <div
                          style={{
                            fontSize: 'clamp(11px, 2vw, 14px)',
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
                    fontSize: '16px',
                    margin: '12px 0',
                  }}
                >
                  {end.detail}
                </p>
              )}

              {/* Boutons */}
              <motion.div
                initial={{
                  opacity: 0,
                  y: 20,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{ delay: 1.1 }}
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '12px',
                  width: '100%',
                  marginTop: '10px',
                }}
              >
                <Button
                  icon="replay"
                  tone="green"
                  onClick={onReplay}
                >
                  Rejouer
                </Button>

                <Button
                  icon="trophy"
                  tone="gold"
                  onClick={onBoard}
                >
                  Classements
                </Button>

                <Button
                  icon="home"
                  tone="violet"
                  onClick={onMenu}
                >
                  Retour au menu
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
