'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { THEMES } from '@/lib/lasergame/themes';
import type { Mode, ThemeKey } from '@/lib/lasergame/types';
import { DOOR_COLORS, DOOR_COUNT, DURATION } from '@/lib/lasergame/world';
import Icon, { type IconName } from './Icon';
import { Button, itemVariants, type Tone } from './ui';

export interface MenuValues { name: string; name2: string; mode: Mode; share: boolean; code: string }

interface Props {
  values: MenuValues;
  onChange: (patch: Partial<MenuValues>) => void;
  themeKey: ThemeKey;
  onTheme: (key: ThemeKey) => void;
  message: string;
  onPlay: () => void;
  onJoin: () => void;
  onWatch: () => void;
  onBoard: () => void;
  onRules: () => void;
}

const MODES: { key: Mode; title: string; text: string; icon: IconName; tone: Tone }[] = [
  { key: 'solo', title: 'Solo', text: 'Contre la montre', icon: 'user', tone: 'cyan' },
  { key: 'bots', title: 'Bots', text: 'Ils tirent sur toi', icon: 'bot', tone: 'red' },
  { key: 'duo', title: 'Duo', text: 'Même écran', icon: 'users', tone: 'gold' },
  { key: 'online', title: 'En ligne', text: 'Défie un ami', icon: 'globe', tone: 'green' },
];

/** Vitrine animée : quatre portes et un tir laser. */
function Showcase({ hero }: { hero: string }) {
  return (
    <div className="showcase" aria-hidden="true">
      {DOOR_COLORS.map((color, i) => (
        <motion.div
          key={color}
          className="door"
          style={{ color }}
          animate={{ y: [0, -10, 0], boxShadow: [`0 0 8px ${color}`, `0 0 28px ${color}`, `0 0 8px ${color}`] }}
          transition={{ repeat: Infinity, duration: 2.4, delay: i * 0.3 }}
        >
          ?
        </motion.div>
      ))}
      <motion.span className="runner" animate={{ left: ['0%', '88%', '0%'] }} transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut' }}>
        {hero}
      </motion.span>
      <motion.i className="beam" animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }} transition={{ repeat: Infinity, duration: 1.8, repeatDelay: 0.8 }} />
    </div>
  );
}

export default function MenuScreen(p: Props) {
  const { values: v, onChange } = p;
  const theme = THEMES[p.themeKey];

  return (
    <div id="menu" className="home">
      <div className="hero">
        <motion.span variants={itemVariants} className="badge">Producted By Idm</motion.span>
        <h1>
          {['LASERGAME', 'EVOLUTION'].map((word) => <span key={word} data-text={word}>{word}</span>)}
        </h1>
        <motion.p variants={itemVariants} className="tagline">{theme.tagline}</motion.p>
        <Showcase hero={theme.hero} />
        <motion.ul variants={itemVariants} className="facts">
          <li><b>{DOOR_COUNT}</b>portes piégées</li>
          <li><b>{DURATION}</b>secondes</li>
          <li><b>{MODES.length}</b>modes de jeu</li>
        </motion.ul>
        <motion.div variants={itemVariants} className="row">
          <Button icon="trophy" tone="gold" onClick={p.onBoard}>Classements</Button>
          <Button icon="book" tone="violet" onClick={p.onRules}>Règles</Button>
        </motion.div>
      </div>

      <motion.div variants={itemVariants} className="console">
        <h2><em>1</em>Choisis ton univers</h2>
        <div className="themes">
          {(Object.keys(THEMES) as ThemeKey[]).map((key) => {
            const [emoji, ...words] = THEMES[key].label.split(' ');
            return (
              <Button key={key} className={`tile${key === p.themeKey ? ' on' : ''}`} aria-pressed={key === p.themeKey} onClick={() => p.onTheme(key)}>
                <span className="emoji">{emoji}</span>
                <strong>{words.join(' ')}</strong>
              </Button>
            );
          })}
        </div>

        <h2><em>2</em>Ton pseudo</h2>
        <label className="field">
          <Icon name="user" />
          <input id="name" aria-label="Pseudo" maxLength={16} value={v.name} placeholder="Entre ton pseudo" onChange={(e) => onChange({ name: e.target.value })} />
        </label>
        {v.mode === 'duo' && (
          <motion.label className="field" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <Icon name="users" />
            <input id="name2" aria-label="Pseudo joueur 2" maxLength={16} value={v.name2} placeholder="Pseudo du joueur 2" onChange={(e) => onChange({ name2: e.target.value })} />
          </motion.label>
        )}

        <h2><em>3</em>Mode de jeu</h2>
        <div className="modes">
          {MODES.map((m) => (
            <Button key={m.key} data-mode={m.key} icon={m.icon} tone={m.tone} className={`tile mode${m.key === v.mode ? ' on' : ''}`} aria-pressed={m.key === v.mode} onClick={() => onChange({ mode: m.key })}>
              <span><strong>{m.title}</strong><small>{m.text}</small></span>
            </Button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {(v.mode === 'solo' || v.mode === 'bots') && (
            <motion.label key="share" className="switch" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <input type="checkbox" checked={v.share} onChange={(e) => onChange({ share: e.target.checked })} />
              <i /> Diffuser ma partie à mes potes
            </motion.label>
          )}
          {v.mode === 'online' && (
            <motion.div key="online" className="row" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <input id="code" aria-label="Code du salon" maxLength={5} placeholder="CODE" value={v.code} onChange={(e) => onChange({ code: e.target.value.toUpperCase() })} />
              <Button id="join" icon="enter" tone="green" onClick={p.onJoin}>Rejoindre</Button>
              <Button id="watch" icon="eye" tone="violet" onClick={p.onWatch}>Regarder</Button>
            </motion.div>
          )}
        </AnimatePresence>

        <Button id="start" icon="play" className="play" onClick={p.onPlay}>
          {v.mode === 'online' ? 'CRÉER UN SALON' : 'JOUER'}
        </Button>
        <p className="msg" role="status">{p.message}</p>
      </motion.div>
    </div>
  );
}
