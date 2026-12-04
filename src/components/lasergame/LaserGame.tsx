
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

  // Notification globale affichée sur le menu principal.
  const [notification, setNotification] = useState('');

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

  // Supprime automatiquement la notification après 5 secondes.
  useEffect(() => {
    if (screen !== 'menu' || !notification) return;

    const timer = setTimeout(() => {
      setNotification('');
    }, 5000);

    return () => clearTimeout(timer);
  }, [screen, notification]);

  // Modifie les paramètres du menu.
  const patch = (p: Partial<MenuValues>) => {
    setValues((v) => ({ ...v, ...p }));
  };

  // Affiche une notification sur l'écran principal.
  const showNotification = (text: string) => {
    setNotification(text);
  };

  // Ouvre une partie.
  const open = (game: Game) => {
    setSession({ id: ++sessionId, game });
    setMessage('');
    setNotification('');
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

  // Ouvre le classement.
  const toBoard = (mode: Mode) => {
    setBoardMode(mode);
    setSession(null);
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
                onNotification={showNotification}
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

      {/* Notification animée sur l'écran principal */}
      <AnimatePresence>
        {screen === 'menu' && notification && (
          <motion.div
            key="main-notification"
            initial={{ opacity: 0, y: -60, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.9 }}
            transition={{
              type: 'spring',
              stiffness: 180,
              damping: 18,
            }}
            role="status"
            style={{
              position: 'fixed',
              top: '20px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 9999,
              width: 'min(92vw, 460px)',
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              padding: '17px 20px',
              borderRadius: '18px',
              color: '#E5FFEF',
              background:
                'linear-gradient(120deg, #153B32, #192D35)',
              border: '1px solid rgba(70,220,150,0.5)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
            }}
          >
            <motion.span
              animate={{ scale: [1, 1.2, 1] }}
              transition={{
                duration: 1.3,
                repeat: Infinity,
              }}
              style={{ fontSize: '27px' }}
            >
              ✓
            </motion.span>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  color: '#83EAB5',
                  fontSize: '10px',
                  fontWeight: 900,
                  letterSpacing: '2px',
                  marginBottom: '5px',
                }}
              >
                NOTIFICATION
              </div>

              <div
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                }}
              >
                {notification}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setNotification('')}
              aria-label="Fermer la notification"
              style={{
                border: 0,
                background: 'transparent',
                color: '#C5FFE0',
                fontSize: '22px',
                cursor: 'pointer',
              }}
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
