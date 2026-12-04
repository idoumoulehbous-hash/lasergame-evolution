
import type { Actor, Point } from './types';

export function createActor(
  name: string,
  pos: Point,
  color: string,
  icon: string,
  extra: Partial<Actor> = {},
): Actor {
  return {
    name,
    x: pos.x,
    y: pos.y,
    rx: pos.x,
    ry: pos.y,
    dir: { dx: 1, dy: 0 },
    color,
    icon,
    trail: [],
    score: 0,
    doors: 0,
    clicks: 0,
    walls: 0,
    history: [],
    crown: false,
    shield: false,
    won: false,
    bot: false,
    stunUntil: 0,
    invertUntil: 0,
    mirrorUntil: 0,
    tripleUntil: 0,
    pierceUntil: 0,
    speedUntil: 0,
    nextMove: 0,
    nextShot: 0,
    queued: null,
    ...extra,
  };
}
