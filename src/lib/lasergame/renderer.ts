// Moteur de rendu Canvas.
import { TILE as T } from './fx';
import type { Game } from './engine';
import { N, idx, DOOR_COLORS } from './world';

function emoji(g: CanvasRenderingContext2D, ch: string, x: number, y: number, size: number) {
  g.font = `${size}px system-ui`;
  g.fillStyle = '#fff';
  g.fillText(ch, x, y);
}

export function draw(g: CanvasRenderingContext2D, s: Game, dt: number, darkLayer: HTMLCanvasElement) {
  const { world, theme, t } = s;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = theme.floor;
  g.fillRect(0, 0, N * T, N * T);
  g.fillStyle = '#ffffff0d';
  for (let i = 0; i < 40; i++) g.fillRect((i * 97 + t * 14) % 630, (i * 53 + t * (6 + (i % 5) * 3)) % 630, 2, 2);

  const pulse = (Math.sin(t * 2.4) + 1) / 2;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const v = world.grid[idx(x, y)];
      if (!v) continue;
      g.fillStyle = theme.wall;
      g.beginPath(); g.roundRect(x * T + 1, y * T + 1, T - 2, T - 2, 8); g.fill();
      g.strokeStyle = theme.a;
      g.globalAlpha = 0.25 + 0.35 * Math.max(0, Math.sin(t * 2 - (x + y) * 0.35));
      g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1;
      if (v === 2) {
        g.strokeStyle = '#ffffff70';
        g.beginPath();
        g.moveTo(x * T + 8, y * T + 5); g.lineTo(x * T + 16, y * T + 13); g.lineTo(x * T + 11, y * T + 19); g.lineTo(x * T + 19, y * T + 26);
        g.moveTo(x * T + 16, y * T + 13); g.lineTo(x * T + 24, y * T + 11);
        g.stroke();
      }
    }
  }

  for (const d of world.doors) {
    if (!d.charges) continue;
    const cx = d.x * T + 15, cy = d.y * T + 15, ready = t >= d.readyAt;
    const w = 6 + 3 * Math.abs(Math.sin(t * 2 + d.x + d.y));
    g.globalAlpha = ready ? 1 : 0.25;
    g.shadowBlur = 8 + 10 * pulse; g.shadowColor = DOOR_COLORS[d.color];
    g.strokeStyle = DOOR_COLORS[d.color]; g.lineWidth = 3;
    g.beginPath(); g.roundRect(cx - 10, cy - 12, 20, 24, [10, 10, 2, 2]); g.stroke();
    g.fillStyle = DOOR_COLORS[d.color] + '55';
    g.fillRect(cx - w / 2, cy - 7, w, 17);
    g.shadowBlur = 0;
    g.fillStyle = '#fff'; g.font = 'bold 11px system-ui';
    g.fillText('?', cx, cy + 1 + Math.sin(t * 3 + d.x) * 2);
    g.globalAlpha = 1;
  }

  const ex = world.exit.x * T + 15, ey = world.exit.y * T + 15;
  for (let i = 0; i < 3; i++) {
    g.strokeStyle = theme.c; g.lineWidth = 3;
    g.beginPath(); g.arc(ex, ey, 9 + i * 5, t * (3 - i) + i * 2, t * (3 - i) + i * 2 + 4); g.stroke();
  }
  emoji(g, theme.exit, ex, ey + 1, 17);

  for (const b of s.shots) {
    g.shadowBlur = 14; g.shadowColor = b.color; g.strokeStyle = b.color; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(b.x * T + 15, b.y * T + 15); g.lineTo((b.x - b.dx * 0.8) * T + 15, (b.y - b.dy * 0.8) * T + 15); g.stroke();
    g.shadowBlur = 0;
  }

  for (const a of s.actors) {
    // interpolation fluide entre les cases
    const k = Math.min(1, dt * 18);
    a.rx += (a.x - a.rx) * k; a.ry += (a.y - a.ry) * k;
    a.trail.push([a.rx, a.ry]); if (a.trail.length > 12) a.trail.shift();
    a.trail.forEach(([x, y], i) => {
      g.globalAlpha = i / 30; g.fillStyle = a.color;
      g.beginPath(); g.arc(x * T + 15, y * T + 15, 3 + i / 2, 0, 7); g.fill();
    });
    g.globalAlpha = t < a.stunUntil ? 0.35 + 0.6 * pulse : 1;
    const cx = a.rx * T + 15, cy = a.ry * T + 15 + Math.sin(t * 7 + a.x) * 1.5;
    g.shadowBlur = 16; g.shadowColor = a.color; g.strokeStyle = a.color; g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.stroke(); g.shadowBlur = 0;
    emoji(g, a.icon, cx, cy + 1, 18);
    g.fillStyle = a.color;
    g.beginPath(); g.arc(cx + a.dir.dx * 15, cy + a.dir.dy * 15, 3.5, 0, 7); g.fill();
    if (a.crown) emoji(g, '👑', cx, cy - 15, 14);
    if (a.shield) { g.strokeStyle = '#fff'; g.setLineDash([5, 5]); g.lineDashOffset = -t * 30; g.beginPath(); g.arc(cx, cy, 17, 0, 7); g.stroke(); g.setLineDash([]); }
    if (a.label) { g.font = 'bold 10px system-ui'; g.fillStyle = '#fff'; g.fillText(a.label, cx, cy + 19); }
    g.globalAlpha = 1;
  }

  if (s.darkUntil > t) {
    const layer = darkLayer;
    const d = layer.getContext('2d')!;
    d.globalCompositeOperation = 'source-over';
    d.fillStyle = '#000e'; d.clearRect(0, 0, 630, 630); d.fillRect(0, 0, 630, 630);
    d.globalCompositeOperation = 'destination-out';
    for (const a of s.actors.filter((q) => !q.bot)) {
      const cx = a.rx * T + 15, cy = a.ry * T + 15, grd = d.createRadialGradient(cx, cy, 20, cx, cy, 110);
      grd.addColorStop(0, '#000'); grd.addColorStop(1, '#0000');
      d.fillStyle = grd; d.beginPath(); d.arc(cx, cy, 110, 0, 7); d.fill();
    }
    g.drawImage(layer, 0, 0);
  }
  s.fx.draw(g, dt);
}
