'use client';
// Orchestrateur des écrans.
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { initAudio } from '@/lib/lasergame/audio';
import { Game } from '@/lib/lasergame/engine';
import { createRoom, joinRoom, watchRoom } from '@/lib/lasergame/net';
import { THEMES } from '@/lib/lasergame/themes';
import type { Mode, Room, ThemeKey } from '@/lib/lasergame/types';
import Background from './Background';
import GameScreen from './GameScreen';
import LeaderboardScreen from './LeaderboardScreen';
import MenuScreen, { type MenuValues } from './MenuScreen';
import RulesScreen from './RulesScreen';
import { screenVariants } from './ui';

type Screen = 'menu' | 'game' | 'board' | 'rules';
interface Session { id: number; game: Game; watchCode?: string }

let sessionId = 0;

export default function LaserGame() {
  const [screen, setScreen] = useState<Screen>('menu');
  // Valeurs identiques côté serveur et navigateur pour éviter les erreurs d'hydratation.
  const [themeKey, setThemeKey] = useState<ThemeKey>('musee');
  const [values, setValues] = useState<MenuValues>({
    name: '', name2: '', mode: 'solo', share: false, code: '',
  });
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [boardMode, setBoardMode] = useState<Mode>('solo');
  const [message, setMessage] = useState('');
  const theme = THEMES[themeKey];

  useEffect(() => {
    for (const v of ['bg', 'a', 'b', 'c'] as const) document.documentElement.style.setProperty(`--${v}`, theme[v]);
  }, [theme]);

  // Restaure les préférences après le premier rendu : serveur et navigateur
  // affichent ainsi exactement le même HTML pendant l'hydratation React.
  useEffect(() => {
    try {
      const raw = localStorage.getItem('lg-preferences-v1');
      if (raw) {
        const saved = JSON.parse(raw) as Partial<MenuValues> & { themeKey?: string };
        const modes: Mode[] = ['solo', 'bots', 'duo', 'online'];
        if (saved.themeKey && saved.themeKey in THEMES) setThemeKey(saved.themeKey as ThemeKey);
        setValues({
          // Les pseudos restent volontairement temporaires : les champs retrouvent
          // leur placeholder à chaque nouvelle ouverture du projet.
          name: '',
          name2: '',
          mode: saved.mode && modes.includes(saved.mode) ? saved.mode : 'solo',
          share: Boolean(saved.share),
          code: typeof saved.code === 'string' ? saved.code.slice(0, 5) : '',
        });
      }
    } catch {
      // Si les anciennes préférences sont invalides, le jeu démarre avec les valeurs par défaut.
    } finally {
      setPreferencesLoaded(true);
    }
  }, []);

  // Ne sauvegarde qu'après la restauration pour ne jamais écraser les données existantes.
  useEffect(() => {
    if (!preferencesLoaded) return;
    try {
      // On conserve les préférences du jeu, mais jamais les pseudos saisis.
      localStorage.setItem('lg-preferences-v1', JSON.stringify({
        themeKey, mode: values.mode, share: values.share, code: values.code,
      }));
    } catch { /* Le jeu continue même si le navigateur bloque le stockage. */ }
  }, [preferencesLoaded, themeKey, values]);

  const patch = (p: Partial<MenuValues>) => setValues((v) => ({ ...v, ...p }));
  const safeTheme = (key: ThemeKey): ThemeKey => (key in THEMES ? key : 'musee');

  const open = (game: Game, watchCode?: string) => {
    setSession({ id: ++sessionId, game, watchCode });
    setMessage('');
    setScreen('game');
  };

  const launch = (mode: Mode, key: ThemeKey, seed: number, room: Room | null) => {
    const names = [values.name.trim() || 'Joueur', values.name2.trim() || 'Joueur 2'];
    open(new Game({ seed, mode, theme: THEMES[key], names, room }));
  };

  const play = async () => {
    initAudio();
    const { mode, share } = values;
    try {
      if (mode === 'online') {
        setMessage('Connexion…');
        const room = await createRoom('online', themeKey);
        return launch('online', themeKey, room.seed, room);
      }
      let room: Room | null = null;
      if (share && mode !== 'duo') room = await createRoom('solo', themeKey);
      launch(mode, themeKey, room ? room.seed : Math.floor(Math.random() * 1e9), room);
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  const join = async () => {
    initAudio();
    setMessage('Connexion…');
    try {
      const room = await joinRoom(values.code);
      const key = safeTheme(room.theme);
      setThemeKey(key);
      launch('online', key, room.seed, room);
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  const watch = useCallback(async (code: string) => {
    setMessage('Connexion…');
    try {
      const snap = await watchRoom(code);
      const key = snap.theme in THEMES ? snap.theme : 'musee';
      setThemeKey(key);
      open(new Game({ seed: snap.seed, mode: snap.kind === 'online' ? 'online' : 'solo', theme: THEMES[key], names: [], spectator: true }), code.toUpperCase());
    } catch (e) {
      setMessage((e as Error).message);
    }
  }, []);

  // liens d'invitation : ?watch=CODE ou ?join=CODE
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const watched = params.get('watch');
    const invited = params.get('join');
    if (watched) void watch(watched);
    else if (invited) {
      patch({ mode: 'online', code: invited.toUpperCase() });
      setMessage('Saisis ton pseudo puis clique sur « Rejoindre ».');
    }
  }, [watch]);

  const toMenu = () => {
    history.replaceState(null, '', location.pathname);
    setSession(null);
    setScreen('menu');
  };

  const toBoard = (mode: Mode) => {
    setBoardMode(mode);
    setSession(null);
    setScreen('board');
  };

  const replay = () => {
    if (!session) return;
    initAudio();
    launch(session.game.mode, themeKey, Math.floor(Math.random() * 1e9), null);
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
                values={values} onChange={patch} themeKey={themeKey} onTheme={setThemeKey} message={message}
                onPlay={play} onJoin={join} onWatch={() => { initAudio(); void watch(values.code); }}
                onBoard={() => toBoard(values.mode)} onRules={() => setScreen('rules')}
              />
            )}
            {screen === 'game' && session && (
              <GameScreen
                game={session.game} watchCode={session.watchCode}
                onMenu={toMenu} onReplay={replay} onBoard={() => toBoard(session.game.mode)}
              />
            )}
            {screen === 'board' && <LeaderboardScreen initialMode={boardMode} onBack={toMenu} />}
            {screen === 'rules' && <RulesScreen onBack={toMenu} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
