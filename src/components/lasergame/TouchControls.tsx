'use client';
import type { Game } from '@/lib/lasergame/engine';
import type { Action } from '@/lib/lasergame/types';
import Icon, { type IconName } from './Icon';

const BUTTONS: [Action, IconName, string][] = [
  ['up', 'up', 'Haut'], ['left', 'left', 'Gauche'], ['fire', 'target', 'Tirer'], ['right', 'right', 'Droite'], ['down', 'down', 'Bas'],
];

export default function TouchControls({ game }: { game: Game }) {
  return (
    <div id="touch">
      {BUTTONS.map(([action, icon, label]) => (
        <button
          key={action}
          type="button"
          data-k={action}
          aria-label={label}
          className={action === 'fire' ? 'fire' : ''}
          onPointerDown={(e) => { e.preventDefault(); game.press(0, action); }}
          onPointerUp={() => game.release(0, action)}
          onPointerLeave={() => game.release(0, action)}
          onPointerCancel={() => game.release(0, action)}
        >
          <Icon name={icon} size={28} />
        </button>
      ))}
    </div>
  );
}
