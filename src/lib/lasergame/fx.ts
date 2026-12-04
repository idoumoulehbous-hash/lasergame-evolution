// Particules, anneaux de choc et textes flottants dessinés sur le canvas.
export const TILE = 30;

interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; s: number }
interface Ring { x: number; y: number; r: number; life: number; color: string }
interface FloatingText { x: number; y: number; text: string; color: string; life: number }

export class Effects {
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private texts: FloatingText[] = [];

  burst(x: number, y: number, color: string, count = 18, speed = 140) {
    const px = x * TILE + 15, py = y * TILE + 15;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 7, v = speed * (0.3 + Math.random());
      this.particles.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.5, color, s: 2 + Math.random() * 3 });
    }
    this.rings.push({ x: px, y: py, r: 4, life: 0.5, color });
  }

  float(x: number, y: number, text: string, color: string) {
    this.texts.push({ x: x * TILE + 15, y: y * TILE, text, color, life: 1.2 });
  }

  draw(g: CanvasRenderingContext2D, dt: number) {
    const alive = <T extends { life: number }>(list: T[], paint: (p: T) => void) =>
      list.filter((p) => {
        p.life -= dt;
        if (p.life <= 0) return false;
        paint(p);
        return true;
      });
    this.particles = alive(this.particles, (p) => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
      g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.color; g.fillRect(p.x, p.y, p.s, p.s);
    });
    this.rings = alive(this.rings, (p) => {
      p.r += 90 * dt; g.globalAlpha = Math.min(1, p.life * 2); g.strokeStyle = p.color; g.lineWidth = 3;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.stroke();
    });
    this.texts = alive(this.texts, (p) => {
      p.y -= 28 * dt; g.globalAlpha = Math.min(1, p.life); g.fillStyle = p.color;
      g.font = 'bold 16px system-ui'; g.lineWidth = 4; g.strokeStyle = '#000b';
      const x = Math.max(50, Math.min(580, p.x));
      g.strokeText(p.text, x, p.y); g.fillText(p.text, x, p.y);
    });
    g.globalAlpha = 1;
  }
}
