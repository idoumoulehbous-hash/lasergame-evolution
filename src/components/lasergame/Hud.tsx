'use client';
import { motion } from 'framer-motion';
import type { HudCard, HudState } from '@/lib/lasergame/types';
import { DURATION } from '@/lib/lasergame/world';

function Card({ id, card }: { id: string; card?: HudCard }) {
  if (!card) return <div />;
  return (
    <motion.div
      id={id}
      className="card"
      key={`${card.score}-${card.doors}-${card.walls}`}
      initial={{ scale: 1.12, boxShadow: '0 0 24px var(--c)' }}
      animate={{ scale: 1, boxShadow: '0 0 0px var(--c)' }}
    >
      <span>{card.name}</span>
      <b>{card.score} pts</b>
      <span>🚪 {card.doors} · 🧱 {card.walls}</span>
    </motion.div>
  );
}

export default function Hud({ hud }: { hud: HudState }) {
  const low = hud.left <= 20;
  return (
    <div id="hud">
      <Card id="p0" card={hud.cards[0]} />
      <div>
        <motion.div id="timer" key={low ? hud.left : 'calm'} className={low ? 'low' : ''} initial={low ? { scale: 1.35 } : false} animate={{ scale: 1 }}>
          {hud.left}
        </motion.div>
        <div className="bar">
          <motion.i animate={{ width: `${Math.min(100, (hud.left / DURATION) * 100)}%` }} />
        </div>
      </div>
      <Card id="p1" card={hud.cards[1]} />
    </div>
  );
}
