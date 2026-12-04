// Logique pure : labyrinthe, portes, séquences, plus court chemin. Aucune dépendance au navigateur.
import type { Door, Effect, Point, Vector, World } from './types';

export const N = 21;
export const DURATION = 180;
export const DOOR_COUNT = 31;
export const DOOR_COLORS = ['#22d3ee', '#e879f9', '#fbbf24', '#4ade80'];
export const idx = (x: number, y: number) => y * N + x;

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const EFFECTS: Effect[] = ['bonus', 'bonus', 'bonus', 'jackpot', 'trap', 'trap', 'teleport', 'invert',
  'time', 'time', 'mirror', 'sound', 'triple', 'pierce', 'speed', 'freeze', 'shield', 'crown', 'dark'];

const pick = <T,>(list: T[], r: () => number): T => list[Math.floor(r() * list.length)];

/** Grille : 0 = sol, 1 = mur solide, 2 = mur destructible. */
export function createWorld(seed: number): World {
  const r = rng(seed);
  const grid: number[] = new Array(N * N).fill(1);
  const stack: [number, number][] = [[1, 1]];
  grid[idx(1, 1)] = 0;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const next = [[2, 0], [-2, 0], [0, 2], [0, -2]]
      .map(([dx, dy]) => [x + dx, y + dy, x + dx / 2, y + dy / 2])
      .filter(([nx, ny]) => nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && grid[idx(nx, ny)]);
    if (!next.length) { stack.pop(); continue; }
    const [nx, ny, mx, my] = pick(next, r);
    grid[idx(mx, my)] = grid[idx(nx, ny)] = 0;
    stack.push([nx, ny]);
  }
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      if (!grid[idx(x, y)] || (x + y) % 2 === 0) continue;
      const v = r();
      if (v < 0.07) grid[idx(x, y)] = 0; // boucles : plusieurs chemins
      else if (v < 0.45) grid[idx(x, y)] = 2; // raccourcis possibles
    }
  }
  const exit = { x: N - 2, y: N - 2 };
  const starts = [{ x: 1, y: 1 }, { x: 1, y: 3 }];
  if (grid[idx(1, 3)]) starts[1] = grid[idx(3, 1)] ? { x: 1, y: 1 } : { x: 3, y: 1 };

  const free: Point[] = [];
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const reserved = x + y < 6 || (x === exit.x && y === exit.y);
      if (!grid[idx(x, y)] && !reserved) free.push({ x, y });
    }
  }
  const doors: Door[] = [];
  while (doors.length < DOOR_COUNT && free.length) {
    const [cell] = free.splice(Math.floor(r() * free.length), 1);
    doors.push({ ...cell, color: Math.floor(r() * 4), effect: pick(EFFECTS, r), charges: r() < 0.3 ? 3 : 1, readyAt: 0 });
  }
  return { grid, doors, exit, starts, r, floors: [...free, ...doors.map(({ x, y }) => ({ x, y }))] };
}

export const nextEffect = (world: World): Effect => pick(EFFECTS, world.r);

/** Séquences secrètes de couleurs. */
export function combo(history: number[]): 'supernova' | 'echo' | null {
  if (history.length < 3) return null;
  const [a, b, c] = history.slice(-3);
  if (a === 0 && b === 1 && c === 2) return 'supernova';
  if (a === b && b === c) return 'echo';
  return null;
}

/** Premier pas du plus court chemin (bots). */
export function pathStep(grid: number[], from: Point, to: Point): Vector {
  const start = idx(from.x, from.y);
  const goal = idx(to.x, to.y);
  const prev = new Map<number, number>([[goal, goal]]);
  const queue = [goal];
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    if (c === start) {
      const n = prev.get(c)!;
      return { dx: (n % N) - from.x, dy: Math.floor(n / N) - from.y };
    }
    for (const n of [c + 1, c - 1, c + N, c - N]) {
      if (n >= 0 && n < N * N && !grid[n] && !prev.has(n)) { prev.set(n, c); queue.push(n); }
    }
  }
  return { dx: 0, dy: 0 };
}
