// Intelligence des bots : patrouille, poursuite, tir en ligne de vue.
import type { Game } from './engine';
import { idx, pathStep } from './world';

export function updateBots(game: Game) {
  const { grid } = game.world;
  game.actors.filter((a) => a.bot).forEach((bot, i) => {
    if (game.t < bot.nextMove || game.t < bot.stunUntil) return;
    const distance = (a: { x: number; y: number }) => Math.abs(a.x - bot.x) + Math.abs(a.y - bot.y);
    const prey = game.players.reduce((a, b) => (distance(a) < distance(b) ? a : b));
    const near = distance(prey);

    if (game.t > 4 && near && near <= 7 && (prey.x === bot.x || prey.y === bot.y)) {
      const dx = Math.sign(prey.x - bot.x), dy = Math.sign(prey.y - bot.y);
      let clear = true;
      for (let k = 1; k < near; k++) if (grid[idx(bot.x + dx * k, bot.y + dy * k)]) clear = false;
      if (clear) { bot.dir = { dx, dy }; game.fire(bot); bot.nextMove = game.t + 0.5; return; }
    }

    let step = near < 10 && i < 2 ? pathStep(grid, bot, prey) : bot.dir;
    if ((!step.dx && !step.dy) || grid[idx(bot.x + step.dx, bot.y + step.dy)] || Math.random() < 0.15) {
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([x, y]) => !grid[idx(bot.x + x, bot.y + y)]);
      const [dx, dy] = open[Math.floor(Math.random() * open.length)] ?? [0, 0];
      step = { dx, dy };
    }
    game.move(bot, step.dx, step.dy);
  });
}
