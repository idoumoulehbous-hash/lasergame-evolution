
'use client';

import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { initAudio } from '@/lib/lasergame/audio';
import { Game } from '@/lib/lasergame/engine';
import { THEMES } from '@/lib/lasergame/themes';
import type { Mode, ThemeKey } from '@/lib/lasergame/types';
import Background from './Background';
import GameScreen from './GameScreen';
import LeaderboardScreen from './LeaderboardScreen';
import MenuScreen, { type MenuValues } from './MenuScreen';
import RulesScreen from './RulesScreen';
import { screenVariants } from './ui';

type Screen = 'menu' | 'game' | 'board' | 'rules';

interface Session {
  id: number;
  game: Game;
}

interface VictoryData {
  title: string;
  score: number;
  doors: number;
  clicks: number;
  time: number;
}

let sessionId = 0;

export default function LaserGame() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [themeKey, setThemeKey] = useState<ThemeKey>('musee');

  const [values, setValues] = useState<MenuValues>({
    name: '',
    name2: '',
    mode: 'solo',
  });

  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [boardMode, setBoardMode] = useState<Mode>('solo');
  const [message, setMessage] = useState('');

  // Informations de l'écran de victoire.
  const [victory, setVictory] = useState<VictoryData | null>(null);

  const theme = THEMES[themeKey];

  // Applique les couleurs du thème.
  useEffect(() => {
    for (const v of ['bg', 'a', 'b', 'c'] as const) {
      document.documentElement.style.setProperty(`--${v}`, theme[v]);
    }
  }, [theme]);

  // Restaure les préférences enregistrées.
  useEffect(() => {
    try {
      const raw = localStorage.getItem('lg-preferences-v1');

      if (raw) {
        const saved = JSON.parse(raw) as Partial<MenuValues> & {
          themeKey?: string;
        };

        const modes: Mode[] = ['solo', 'bots', 'duo'];

        if (saved.themeKey && saved.themeKey in THEMES) {
          setThemeKey(saved.themeKey as ThemeKey);
        }

        setValues({
          name: '',
          name2: '',
          mode:
            saved.mode && modes.includes(saved.mode)
              ? saved.mode
              : 'solo',
        });
      }
    } catch {
      // Préférences invalides : valeurs par défaut.
    } finally {
      setPreferencesLoaded(true);
    }
  }, []);

  // Sauvegarde les préférences.
  useEffect(() => {
    if (!preferencesLoaded) return;

    try {
      localStorage.setItem(
        'lg-preferences-v1',
        JSON.stringify({
          themeKey,
          mode: values.mode,
        })
      );
    } catch {
      // Le jeu continue même si le stockage est indisponible.
    }
  }, [preferencesLoaded, themeKey, values.mode]);

  // Modifie les paramètres du menu.
  const patch = (p: Partial<MenuValues>) => {
    setValues((v) => ({ ...v, ...p }));
  };

  // Ouvre une partie.
  const open = (game: Game) => {
    setSession({ id: ++sessionId, game });
    setVictory(null);
    setMessage('');
    setScreen('game');
  };

  // Démarre une partie Solo, Bots ou Duo.
  const play = () => {
    initAudio();

    const names = [
      values.name.trim() || 'Joueur',
      values.name2.trim() || 'Joueur 2',
    ];

    const seed = Math.floor(Math.random() * 1e9);

    open(
      new Game({
        seed,
        mode: values.mode,
        theme,
        names,
      })
    );
  };

  // Retourne au menu.
  const toMenu = () => {
    setSession(null);
    setScreen('menu');
  };

  // Ferme l'écran de victoire.
  const closeVictory = () => {
    setVictory(null);
  };

  // Ouvre le classement.
  const toBoard = (mode: Mode) => {
    setBoardMode(mode);
    setSession(null);
    setVictory(null);
    setScreen('board');
  };

  // Relance une partie avec le même mode.
  const replay = () => {
    if (!session) return;

    initAudio();

    const names = [
      values.name.trim() || 'Joueur',
      values.name2.trim() || 'Joueur 2',
    ];

    open(
      new Game({
        seed: Math.floor(Math.random() * 1e9),
        mode: session.game.mode,
        theme,
        names,
      })
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <Background theme={theme} />

      <main>
        <AnimatePresence mode="wait">
          <motion.div
            key={screen === 'game' ? `game-${session?.id}` : screen}
            className="screen"
            variants={screenVariants}
            initial="hidden"
            animate="show"
            exit="exit"
          >
            {screen === 'menu' && (
              <MenuScreen
                values={values}
                onChange={patch}
                themeKey={themeKey}
                onTheme={setThemeKey}
                message={message}
                onPlay={play}
                onBoard={() => toBoard(values.mode)}
                onRules={() => setScreen('rules')}
              />
            )}

            {screen === 'game' && session && (
              <GameScreen
                game={session.game}
                onMenu={toMenu}
                onReplay={replay}
                onBoard={() => toBoard(session.game.mode)}
                onVictory={setVictory}
              />
            )}

            {screen === 'board' && (
              <LeaderboardScreen
                initialMode={boardMode}
                onBack={toMenu}
              />
            )}

            {screen === 'rules' && (
              <RulesScreen onBack={toMenu} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Grand écran de victoire sur le menu principal */}
      <AnimatePresence>
        {screen === 'menu' && victory && (
          <motion.div
            key="victory-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              boxSizing: 'border-box',
              background: 'rgba(5, 7, 20, 0.96)',
              backdropFilter: 'blur(18px)',
              overflowY: 'auto',
            }}
          >
            {/* Lumières décoratives */}
            <motion.div
              animate={{
                opacity: [0.25, 0.65, 0.25],
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
              }}
              style={{
                position: 'absolute',
                width: 'min(80vw, 700px)',
                height: 'min(80vw, 700px)',
                borderRadius: '50%',
                background:
                  'radial-gradient(circle, rgba(130,75,255,0.24), transparent 70%)',
                pointerEvents: 'none',
              }}
            />

            <motion.div
              initial={{
                opacity: 0,
                scale: 0.55,
                y: 100,
                rotateX: 15,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                rotateX: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.8,
                y: -70,
              }}
              transition={{
                type: 'spring',
                stiffness: 100,
                damping: 16,
              }}
              style={{
                position: 'relative',
                width: 'min(100%, 900px)',
                minHeight: 'min(85vh, 760px)',
                padding: 'clamp(24px, 5vw, 55px)',
                boxSizing: 'border-box',
                borderRadius: '32px',
                textAlign: 'center',
                color: '#fff',
                background:
                  'linear-gradient(145deg, #29204D 0%, #111426 55%, #172B3A 100%)',
                border: '1px solid rgba(255,215,106,0.45)',
                boxShadow:
                  '0 0 100px rgba(150,90,255,0.22), 0 30px 100px #000',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '20px',
                overflow: 'hidden',
              }}
            >
              {/* Trophée */}
              <motion.div
                animate={{
                  y: [0, -15, 0],
                  rotate: [0, 7, -7, 0],
                  scale: [1, 1.12, 1],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                }}
                style={{
                  fontSize: 'clamp(75px, 12vw, 120px)',
                  filter:
                    'drop-shadow(0 0 30px rgba(255,215,106,0.5))',
                }}
              >
                🏆
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                style={{
                  color: '#FFD76A',
                  fontSize: '13px',
                  fontWeight: 900,
                  letterSpacing: '5px',
                }}
              >
                MISSION ACCOMPLIE
              </motion.div>

              {/* Titre de victoire */}
              <motion.h1
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  delay: 0.4,
                  type: 'spring',
                }}
                style={{
                  fontSize: 'clamp(30px, 6vw, 58px)',
                  lineHeight: 1.15,
                  margin: 0,
                  fontWeight: 950,
                  background:
                    'linear-gradient(90deg, #FFF0A8, #FFD76A, #FF9F43)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {victory.title}
              </motion.h1>

              <p
                style={{
                  color: '#C8C4DD',
                  fontSize: '17px',
                  margin: 0,
                }}
              >
                Incroyable ! Tu as réussi à trouver la sortie.
              </p>

              {/* Score */}
              <motion.div
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  delay: 0.6,
                  type: 'spring',
                }}
                style={{
                  width: '100%',
                  padding: '25px 15px',
                  boxSizing: 'border-box',
                  borderRadius: '24px',
                  background: 'rgba(255,215,106,0.10)',
                  border: '1px solid rgba(255,215,106,0.35)',
                }}
              >
                <div
                  style={{
                    color: '#E6D5A5',
                    fontSize: '13px',
                    letterSpacing: '4px',
                  }}
                >
                  SCORE TOTAL
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 25 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.85 }}
                  style={{
                    fontSize: 'clamp(55px, 10vw, 90px)',
                    fontWeight: 950,
                    color: '#FFD76A',
                    textShadow:
                      '0 0 35px rgba(255,215,106,0.3)',
                  }}
                >
                  {victory.score.toLocaleString('fr-FR')}
                </motion.div>

                <div style={{ color: '#D4C9A8' }}>
                  POINTS
                </div>
              </motion.div>

              {/* Statistiques */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(3, minmax(0, 1fr))',
                  width: '100%',
                  gap: '12px',
                }}
              >
                {[
                  {
                    icon: '🚪',
                    value: victory.doors,
                    label: 'PORTES',
                  },
                  {
                    icon: '⚡',
                    value: victory.clicks,
                    label: 'ACTIONS',
                  },
                  {
                    icon: '⏱️',
                    value: `${victory.time} s`,
                    label: 'TEMPS',
                  },
                ].map((item, index) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 1 + index * 0.15,
                    }}
                    style={{
                      padding: '20px 8px',
                      borderRadius: '18px',
                      background: 'rgba(255,255,255,0.07)',
                      border:
                        '1px solid rgba(255,255,255,0.12)',
                    }}
                  >
                    <div style={{ fontSize: '30px' }}>
                      {item.icon}
                    </div>

                    <div
                      style={{
                        fontSize: 'clamp(20px, 4vw, 30px)',
                        fontWeight: 900,
                        margin: '8px 0',
                      }}
                    >
                      {item.value}
                    </div>

                    <div
                      style={{
                        color: '#AAA8C2',
                        fontSize: '11px',
                        fontWeight: 800,
                      }}
                    >
                      {item.label}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Bouton de fermeture */}
              <motion.button
                whileHover={{ scale: 1.06, y: -3 }}
                whileTap={{ scale: 0.95 }}
                onClick={closeVictory}
                style={{
                  width: '100%',
                  maxWidth: '380px',
                  padding: '19px',
                  border: 0,
                  borderRadius: '16px',
                  background:
                    'linear-gradient(90deg, #FFD76A, #FF9F43)',
                  color: '#21162A',
                  fontSize: '17px',
                  fontWeight: 950,
                  cursor: 'pointer',
                  boxShadow:
                    '0 8px 30px rgba(255,180,60,0.25)',
                }}
              >
                CONTINUER VERS LE MENU
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
