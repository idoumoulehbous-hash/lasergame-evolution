// Échange d'état avec le salon : duel en ligne et vue visiteur.
import { createActor } from './actor';
import type { Game } from './engine';
import type { Actor, PlayerState } from './types';
import { N } from './world';

export function serialize(game: Game): PlayerState {
  const p = game.players[0];
  const state: PlayerState = {
    name: p.name, x: p.x, y: p.y, dx: p.dir.dx, dy: p.dir.dy, score: p.score, doors: p.doors, walls: p.walls,
    crown: p.crown, shield: p.shield, left: Math.max(0, game.left), won: p.won, over: game.phase === 'end',
    broken: game.broken.slice(-300), shots: game.shotLog,
    used: game.world.doors.flatMap((d, i) => (d.charges ? [] : [i])),
  };
  if (game.mode === 'bots') state.bots = game.actors.filter((a) => a.bot).map((a) => [a.x, a.y]);
  return state;
}

function mirror(game: Game, data: PlayerState, slot: number, previous?: Actor): Actor {
  const a = previous ?? createActor(data.name, data, slot ? game.theme.b : game.theme.a, game.theme.hero, { remote: true });
  if (!previous) game.actors.push(a);
  return Object.assign(a, {
    name: String(data.name), label: String(data.name), x: data.x, y: data.y, dir: { dx: data.dx, dy: data.dy },
    score: data.score, doors: data.doors, walls: data.walls, crown: data.crown, shield: data.shield,
  });
}

function applyWorld(game: Game, data: PlayerState, slot: number, color: string, owner?: Actor) {
  for (const w of data.broken) {
    if (game.world.grid[w] === 2) {
      game.world.grid[w] = 0;
      game.fx.burst(w % N, Math.floor(w / N), color, 16);
    }
  }
  for (const s of data.shots) {
    const id = `${slot}:${s.id}`;
    if (game.seen.has(id)) continue;
    game.seen.add(id);
    game.shots.push({ x: s.x, y: s.y, dx: s.dx, dy: s.dy, owner, color, remote: true });
    game.sound('shot');
  }
}

/** Applique l'état de l'adversaire (duel en ligne). */
export function applyRival(game: Game, data: PlayerState, slot: number) {
  game.rival = mirror(game, data, slot, game.rival);
  applyWorld(game, data, slot, game.rival.color, game.rival);
  if (data.won && game.phase === 'play') {
    game.rivalWon = true;
    game.finish(null);
  }
}

/** Applique l'état de tous les joueurs (vue visiteur). */
export function applySpectator(game: Game, players: (PlayerState | null)[]) {
  players.forEach((data, slot) => {
    if (!data || data.x === undefined) return;
    const announced = game.players[slot]?.won;
    const actor = (game.players[slot] = mirror(game, data, slot, game.players[slot]));
    applyWorld(game, data, slot, actor.color);
    actor.won = data.won;
    if (data.won && !announced) { game.banner(`🏆 ${actor.name}`); game.sound('win'); }
    if (slot === 0) for (const i of data.used) game.world.doors[i].charges = 0;
    const bots = game.actors.filter((a) => a.bot);
    data.bots?.forEach(([x, y], i) => {
      if (bots[i]) Object.assign(bots[i], { x, y });
      else game.actors.push(createActor('Bot', { x, y }, '#fb7185', game.theme.foe, { bot: true }));
    });
    game.left = data.left;
  });
}
