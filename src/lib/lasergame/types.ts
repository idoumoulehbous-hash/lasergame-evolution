export const MODES = ['solo', 'bots', 'duo', 'online'] as const;
export type Mode = (typeof MODES)[number];
export type ThemeKey = 'musee' | 'explo' | 'surf';
export type Action = 'up' | 'down' | 'left' | 'right' | 'fire';
export type Phase = 'wait' | 'count' | 'play' | 'pause' | 'end' | 'watch';
export type SoundName = 'shot' | 'good' | 'bad' | 'warp' | 'break' | 'clang' | 'hit' | 'weird' | 'tick' | 'win';

export type Effect =
  | 'bonus' | 'jackpot' | 'trap' | 'teleport' | 'invert' | 'mirror' | 'time' | 'sound'
  | 'triple' | 'pierce' | 'speed' | 'freeze' | 'shield' | 'crown' | 'dark';

export interface Point { x: number; y: number }
export interface Vector { dx: number; dy: number }
export interface Door extends Point { color: number; effect: Effect; charges: number; readyAt: number }
export interface World {
  grid: number[];
  doors: Door[];
  exit: Point;
  starts: Point[];
  floors: Point[];
  r: () => number;
}

export interface Actor extends Point {
  name: string; label?: string; color: string; icon: string;
  rx: number; ry: number; dir: Vector; trail: [number, number][];
  score: number; doors: number; clicks: number; walls: number; history: number[];
  crown: boolean; shield: boolean; won: boolean; bot: boolean; remote: boolean;
  stunUntil: number; invertUntil: number; mirrorUntil: number; tripleUntil: number;
  pierceUntil: number; speedUntil: number; nextMove: number; nextShot: number;
  queued: Action | null;
}

export interface Shot extends Point, Vector { color: string; owner?: Actor; pierce?: boolean; remote?: boolean }
export interface NetShot extends Point, Vector { id: number }

export interface PlayerState extends Point, Vector {
  name: string; score: number; doors: number; walls: number; crown: boolean; shield: boolean;
  left: number; won: boolean; over: boolean; broken: number[]; shots: NetShot[]; used: number[];
  bots?: [number, number][];
}
export interface Room { code: string; token: string; slot: number; seed: number; theme: ThemeKey }
export interface RoomSnapshot {
  seed: number; theme: ThemeKey; kind: 'solo' | 'online'; startAt: number; now: number;
  players: (PlayerState | null)[];
}

export interface ScoreEntry {
  name: string; score: number; doors: number; clicks: number; walls: number; time: number; date: number;
}

export interface HudCard { name: string; score: number; doors: number; walls: number }
export interface HudState { cards: HudCard[]; left: number; inverted: boolean }
export interface EndResult { title: string; detail: string; entry: Omit<ScoreEntry, 'date'> | null }
