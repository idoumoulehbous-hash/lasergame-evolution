
// Moteur d'une partie : état, déplacements, tirs, portes, chronomètre.
// Indépendant de React.

import { createActor } from './actor';
import { updateBots } from './bots';
import { DOOR_EFFECTS } from './doors';
import { Effects } from './fx';
import type { Theme } from './themes';
import type {
  Action,
  Actor,
  Door,
  EndResult,
  HudState,
  Mode,
  Phase,
  Shot,
  SoundName,
  World,
} from './types';
import { DOOR_COLORS, DURATION, N, combo, createWorld, idx, nextEffect } from './world';

export interface GameEvents {
  banner(text: string): void;
  shake(): void;
  sound(name: SoundName): void;
  end(result: EndResult): void;
}

export interface GameOptions {
  seed: number;
  mode: Mode;
  theme: Theme;
  names: string[];
}

const DIRECTIONS: Record<Exclude<Action, 'fire'>, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export class Game {
  readonly mode: Mode;
  readonly theme: Theme;
  readonly world: World;
  readonly fx = new Effects();

  players: Actor[] = [];
  actors: Actor[] = [];
  rival?: Actor;
  shots: Shot[] = [];
  broken: number[] = [];
  held = new Set<string>();

  phase: Phase;
  t = 0;
  left = DURATION;
  darkUntil = 0;

  private mutation = 30;
  private lastTick = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];

  events: GameEvents = {
    banner() {},
    shake() {},
    sound() {},
    end() {},
  };

  constructor({
    seed,
    mode,
    theme,
    names,
  }: GameOptions) {
    this.mode = mode;
    this.theme = theme;
    this.world = createWorld(seed);

    this.phase = 'count';

    const colors = [theme.a, theme.b];
    const slot = 0;

    this.players =
      mode === 'duo'
        ? [0, 1].map((i) =>
            createActor(
              names[i],
              this.world.starts[i],
              colors[i],
              theme.hero,
              { label: names[i] },
            ),
          )
        : [
            createActor(
              names[0],
              this.world.starts[slot],
              colors[slot],
              theme.hero,
            ),
          ];

    const bots =
      mode === 'bots'
        ? [[N - 2, 1], [1, N - 2], [11, 11]].map(([x, y]) =>
            createActor('Bot', { x, y }, '#fb7185', theme.foe, {
              bot: true,
            }),
          )
        : [];

    this.actors = [...this.players, ...bots];
  }

  /* ----- utilitaires ----- */

  banner(text: string) {
    this.events.banner(text);
  }

  shake() {
    this.events.shake();
  }

  sound(name: SoundName) {
    this.events.sound(name);
  }

  later(ms: number, fn: () => void) {
    this.timers.push(setTimeout(fn, ms));
  }

  destroy() {
    this.timers.forEach(clearTimeout);
    this.events = {
      banner() {},
      shake() {},
      sound() {},
      end() {},
    };
  }

  start() {
    this.phase = 'play';
  }

  togglePause(): boolean {
    if (this.phase !== 'play' && this.phase !== 'pause') {
      return false;
    }

    this.phase = this.phase === 'play' ? 'pause' : 'play';
    this.held.clear();

    return true;
  }

  /* ----- commandes ----- */

  press(index: number, action: Action) {
    if (this.phase !== 'play') return;

    const p = this.players[this.mode === 'duo' ? index : 0];

    if (!p) return;

    p.clicks++;

    if (action === 'fire') {
      this.fire(p);
    } else {
      p.queued = action;
      this.held.add(`${index}:${action}`);
    }
  }

  release(index: number, action: Action) {
    this.held.delete(`${index}:${action}`);
  }

  private controls() {
    this.players.forEach((p, i) => {
      const isHeld = (a: string) =>
        this.mode === 'duo'
          ? this.held.has(`${i}:${a}`)
          : this.held.has(`0:${a}`) || this.held.has(`1:${a}`);

      const action =
        p.queued ??
        (Object.keys(DIRECTIONS) as (keyof typeof DIRECTIONS)[]).find(
          isHeld,
        );

      if (
        action &&
        action !== 'fire' &&
        this.phase === 'play' &&
        this.move(p, ...DIRECTIONS[action])
      ) {
        p.queued = null;
      }
    });
  }

  /* ----- score et temps ----- */

  addScore(p: Actor, value: number) {
    if (p.mirrorUntil > this.t) value = -value;
    if (p.crown && value > 0) value = Math.round(value * 1.5);

    p.score = Math.max(0, p.score + value);

    this.fx.float(
      p.x,
      p.y,
      `${value > 0 ? '+' : ''}${value}`,
      value > 0 ? '#4ade80' : '#fb7185',
    );
  }

  addTime(p: Actor, seconds: number) {
    this.left = Math.max(0, this.left + seconds);

    this.fx.float(
      p.x,
      p.y - 1,
      `${seconds > 0 ? '+' : ''}${seconds} s`,
      seconds > 0 ? '#67e8f9' : '#fb7185',
    );
  }

  /* ----- portes ----- */

  enterDoor(p: Actor, d: Door) {
    p.doors++;
    d.charges--;
    d.readyAt = this.t + 6;

    this.fx.burst(d.x, d.y, DOOR_COLORS[d.color], 30);

    const effect = d.effect;
    d.effect = nextEffect(this.world);

    const message = DOOR_EFFECTS[effect](this, p);

    p.history.push(d.color);

    const sequence = combo(p.history);

    if (!sequence) return this.banner(message);

    p.history = [];

    if (sequence === 'supernova') {
      this.addScore(p, 500);

      for (let y = p.y - 2; y <= p.y + 2; y++) {
        for (let x = p.x - 2; x <= p.x + 2; x++) {
          if (
            x > 0 &&
            y > 0 &&
            x < N - 1 &&
            y < N - 1 &&
            this.world.grid[idx(x, y)] === 2
          ) {
            this.breakWall(p, x, y);
          }
        }
      }

      this.fx.burst(p.x, p.y, '#ffffff', 120, 420);
      this.banner('✨ SUPERNOVA ✨');
    } else {
      this.addTime(p, 15);
      this.banner('ÉCHO TEMPOREL');
    }

    this.sound('win');
    this.shake();
  }

  breakWall(p: Actor, x: number, y: number) {
    this.world.grid[idx(x, y)] = 0;
    this.broken.push(idx(x, y));

    p.walls++;
    this.addScore(p, 20);

    this.fx.burst(x, y, this.theme.a, 26, 200);
    this.sound('break');
  }

  /* ----- déplacements et tirs ----- */

  move(p: Actor, dx: number, dy: number): boolean {
    if (this.t < p.nextMove || this.t < p.stunUntil) return false;

    if (p.invertUntil > this.t) {
      dx = -dx;
      dy = -dy;
    }

    p.dir = { dx, dy };
    p.nextMove =
      this.t + (p.bot ? 0.34 : p.speedUntil > this.t ? 0.07 : 0.13);

    const x = p.x + dx;
    const y = p.y + dy;

    if (this.world.grid[idx(x, y)]) return true;

    p.x = x;
    p.y = y;

    if (p.bot) return true;

    const door = this.world.doors.find(
      (d) =>
        d.x === x &&
        d.y === y &&
        d.charges &&
        this.t >= d.readyAt,
    );

    if (door) this.enterDoor(p, door);

    if (p.x === this.world.exit.x && p.y === this.world.exit.y) {
      this.finish(p);
    }

    return true;
  }

  fire(p: Actor) {
    if (this.t < p.nextShot || this.t < p.stunUntil) return;

    p.nextShot = this.t + (p.bot ? 1.4 : 0.45);

    const { dx, dy } = p.dir;

    const directions =
      p.tripleUntil > this.t
        ? [[dx, dy], [dy, dx], [-dy, -dx]]
        : [[dx, dy]];

    for (const [ax, ay] of directions) {
      this.shots.push({
        x: p.x,
        y: p.y,
        dx: ax,
        dy: ay,
        owner: p,
        color: p.color,
        pierce: p.pierceUntil > this.t,
      });
    }

    this.sound('shot');
  }

  private hit(victim: Actor, shooter?: Actor) {
    if (victim.stunUntil > this.t) return;

    if (victim.shield) {
      victim.shield = false;
      this.sound('clang');
      return;
    }

    victim.stunUntil = this.t + 1.2;

    this.fx.burst(victim.x, victim.y, victim.color, 30);
    this.sound('hit');

    if (!victim.bot) {
      this.shake();
      this.addScore(victim, -30);
    }

    if (shooter && !shooter.bot) {
      this.addScore(shooter, 40);
    }
  }

  private updateShots(dt: number) {
    this.shots = this.shots.filter((b) => {
      // Petits pas pour ne rien traverser.
      for (let n = 0; n < 4; n++) {
        b.x += b.dx * dt * 3.5;
        b.y += b.dy * dt * 3.5;

        const cx = Math.round(b.x);
        const cy = Math.round(b.y);

        const wall =
          cx < 0 || cy < 0 || cx >= N || cy >= N
            ? 1
            : this.world.grid[idx(cx, cy)];

        if (wall) {
          const shooter =
            b.owner && !b.owner.bot ? b.owner : null;

          if (wall === 2 && shooter) {
            this.breakWall(shooter, cx, cy);
            if (b.pierce) continue;
            return false;
          }

          this.fx.burst(
            cx - b.dx / 2,
            cy - b.dy / 2,
            '#ffffff',
            6,
            80,
          );

          if (wall === 1 && shooter) {
            this.addTime(shooter, -3);
            this.sound('clang');
          }

          return false;
        }

        const target = this.actors.find(
          (a) =>
            a !== b.owner &&
            !(b.owner?.bot && a.bot) &&
            Math.abs(a.x - b.x) < 0.45 &&
            Math.abs(a.y - b.y) < 0.45,
        );

        if (target) {
          this.hit(target, b.owner);
          return false;
        }
      }

      return true;
    });
  }

  /* ----- boucle ----- */

  update(dt: number) {
    if (this.phase === 'end') {
      this.t += dt;
      return;
    }

    if (this.phase !== 'play') return;

    this.t += dt;

    // Le chronomètre avance selon le temps écoulé dans la partie.
    this.left -= dt;

    this.controls();

    if ((this.phase as Phase) !== 'play') return;

    updateBots(this);
    this.updateShots(dt);

    this.mutation -= dt;

    if (this.mutation <= 0) {
      this.mutation = 30;

      for (const d of this.world.doors) {
        d.effect = nextEffect(this.world);
        d.color = Math.floor(Math.random() * 4);

        if (d.charges) {
          this.fx.burst(d.x, d.y, DOOR_COLORS[d.color], 5, 60);
        }
      }

      this.banner('⚠ MUTATION DES PORTES');
      this.sound('weird');
    }

    const second = Math.ceil(this.left);

    if (second <= 10 && second !== this.lastTick) {
      this.lastTick = second;
      this.sound('tick');
    }

    if (this.left <= 0) {
      this.finish(null);
    }
  }

  finish(winner: Actor | null) {
    if (this.phase === 'end') return;

    this.phase = 'end';
    this.shots = [];
    this.held.clear();

    if (!winner) {
      this.sound('bad');
      this.shake();

      this.events.end({
        title: '⏱ Temps écoulé',
        detail: 'Score non classé. On retente ?',
        entry: null,
      });

      return;
    }

    const time = Math.min(999, Math.round(this.t));
    const bonus = 500 + Math.ceil(this.left) * 5;

    winner.score += bonus;
    winner.won = true;

    this.sound('win');

    for (let i = 0; i < 8; i++) {
      this.later(i * 160, () =>
        this.fx.burst(
          2 + Math.random() * 17,
          2 + Math.random() * 17,
          DOOR_COLORS[i % 4],
          45,
          240,
        ),
      );
    }

    const { name, score, doors, clicks, walls } = winner;

    this.events.end({
      title: `🏆 ${name} a trouvé la sortie !`,
      detail: `Score : ${score} (dont ${bonus} de sortie) · ${doors} portes · ${clicks} actions · ${time} s`,
      entry: { name, score, doors, clicks, walls, time },
    });
  }

  hud(): HudState {
    const list = this.players.filter(Boolean);

    return {
      cards: list.map(({ name, score, doors, walls }) => ({
        name,
        score,
        doors,
        walls,
      })),
      left: Math.max(0, Math.ceil(this.left)),
      inverted: this.players.some(
        (p) => p && p.invertUntil > this.t,
      ),
    };
  }
}
