// Effets des portes : ajouter une entrée ici (et dans EFFECTS) crée une nouvelle surprise.
import type { Game } from './engine';
import type { Actor, Effect } from './types';

type Handler = (game: Game, p: Actor) => string;

export const DOOR_EFFECTS: Record<Effect, Handler> = {
  bonus: (g, p) => {
    g.addScore(p, 100); g.sound('good');
    return `Tu découvres ${g.theme.finds[Math.floor(Math.random() * g.theme.finds.length)]} !`;
  },
  jackpot: (g, p) => { g.addScore(p, 300); g.sound('win'); g.fx.burst(p.x, p.y, '#fbbf24', 60, 260); return 'JACKPOT !'; },
  trap: (g, p) => {
    if (p.shield) { p.shield = false; g.sound('clang'); return 'Bouclier : piège annulé'; }
    g.addScore(p, -50); g.sound('bad'); g.shake(); return 'PIÈGE !';
  },
  teleport: (g, p) => {
    const c = g.world.floors[Math.floor(Math.random() * g.world.floors.length)];
    g.fx.burst(p.x, p.y, '#c084fc', 30);
    p.x = p.rx = c.x; p.y = p.ry = c.y; p.trail.length = 0;
    g.fx.burst(c.x, c.y, '#c084fc', 30); g.sound('warp'); return 'TÉLÉPORTATION';
  },
  invert: (g, p) => { p.invertUntil = g.t + 5; g.sound('weird'); g.shake(); return 'COMMANDES INVERSÉES'; },
  mirror: (g, p) => { p.mirrorUntil = g.t + 10; g.sound('weird'); return 'POINTS INVERSÉS 10 s'; },
  time: (g, p) => { g.addTime(p, 10); g.sound('good'); return 'TEMPS BONUS'; },
  sound: (g, p) => { g.sound('weird'); g.later(450, () => g.sound('weird')); g.addScore(p, 25); return 'COUAC ?!'; },
  triple: (g, p) => { p.tripleUntil = g.t + 15; g.sound('good'); return 'TRIPLE LASER'; },
  pierce: (g, p) => { p.pierceUntil = g.t + 12; g.sound('good'); return 'LASER PERFORANT'; },
  speed: (g, p) => { p.speedUntil = g.t + 8; g.sound('warp'); return 'TURBO'; },
  freeze: (g, p) => { p.stunUntil = g.t + 2; g.sound('bad'); return 'GELÉ 2 s'; },
  shield: (g, p) => { p.shield = true; g.sound('good'); return 'Accessoire : BOUCLIER'; },
  crown: (g, p) => { p.crown = true; g.sound('win'); return 'Accessoire : COURONNE ×1,5'; },
  dark: (g) => { g.darkUntil = g.t + 7; g.sound('bad'); return 'PANNE DE LUMIÈRE'; },
};
