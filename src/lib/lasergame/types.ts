
export const MODES = ['solo', 'bots', 'duo'] as const;
export type Mode = (typeof MODES)[number];

export type ThemeKey = 'musee' | 'explo' | 'surf';
export type Action = 'up' | 'down' | 'left' | 'right' | 'fire';
export type Phase = 'wait' | 'count' | 'play' | 'pause' | 'end';

export type SoundName =
  | 'shot' | 'good' | 'bad' | 'warp' | 'break'
  | 'clang' | 'hit' | 'weird' | 'tick' | 'win';

export type Effect =
  | 'bonus' | 'jackpot' | 'trap' | 'teleport' | 'invert' | 'mirror' | 'time' | 'sound'
  | 'triple' | 'pierce' | 'speed' | 'freeze' | 'shield' | 'crown' | 'dark';

export interface Point {
  x: number;
  y: number;
}

export interface Vector {
  dx: number;
  dy: number;
}

export interface Door extends Point {
  color: number;
  effect: Effect;
  charges: number;
  readyAt: number;
}

export interface World {
  grid: number[];
  doors: Door[];
  exit: Point;
  starts: Point[];
  floors: Point[];
  r: () => number;
}

export interface Actor extends Point {
  name: string;
  label?: string;
  color: string;
  icon: string;
  rx: number;
  ry: number;
  dir: Vector;
  trail: [number, number][];
  score: number;
  doors: number;
  clicks: number;
  walls: number;
  history: number[];
  crown: boolean;
  shield: boolean;
  won: boolean;
  bot: boolean;
  stunUntil: number;
  invertUntil: number;
  mirrorUntil: number;
  tripleUntil: number;
  pierceUntil: number;
  speedUntil: number;
  nextMove: number;
  nextShot: number;
  queued: Action | null;
}

export interface Shot extends Point, Vector {
  color: string;
  owner?: Actor;
  pierce?: boolean;
}

export interface ScoreEntry {
  name: string;
  score: number;
  doors: number;
  clicks: number;
  walls: number;
  time: number;
  date: number;
}

export interface HudCard {
  name: string;
  score: number;
  doors: number;
  walls: number;
}

export interface HudState {
  cards: HudCard[];
  left: number;
  inverted: boolean;
}

export interface EndResult {
  title: string;
  detail: string;
  entry: Omit<ScoreEntry, 'date'> | null;
}
