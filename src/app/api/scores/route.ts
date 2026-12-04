import { MODES, type Mode, type ScoreEntry } from '@/lib/lasergame/types';
import { redis, reply, readBody, persistent } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const num = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
const isMode = (m: unknown): m is Mode => MODES.includes(m as Mode);

export async function GET(req: Request) {
  try {
    const mode = new URL(req.url).searchParams.get('mode');
    const [list] = await redis(['LRANGE', `lg:scores:${isMode(mode) ? mode : 'solo'}`, 0, 499]);
    return reply({ scores: ((list ?? []) as string[]).map((s) => JSON.parse(s)), persistent });
  } catch {
    return reply({ error: 'Serveur indisponible' }, 500);
  }
}

export async function POST(req: Request) {
  try {
    const b = await readBody(req);
    if (!isMode(b.mode)) return reply({ error: 'mode' }, 400);

    if (b.action === 'delete') {
      const key = `lg:scores:${b.mode}`;
      const [list] = await redis(['LRANGE', key, 0, 499]);
      const entries = ((list ?? []) as string[]).map((raw) => {
        try { return JSON.parse(raw) as ScoreEntry; } catch { return null; }
      }).filter((entry): entry is ScoreEntry => entry !== null);
      const same = (entry: ScoreEntry) => Boolean(
        entry.name === String(b.name || 'Anonyme').slice(0, 16) &&
        entry.score === num(b.score, 99999) && entry.doors === num(b.doors, 999) &&
        entry.clicks === num(b.clicks, 99999) && entry.walls === num(b.walls, 999) &&
        entry.time === num(b.time, 999));
      const index = entries.findIndex(same);
      if (index >= 0) {
        entries.splice(index, 1);
        const commands: [string, string, ...(string | number)[]][] = [['DEL', key]];
        if (entries.length) commands.push(...entries.map((entry) => ['RPUSH', key, JSON.stringify(entry)] as [string, string, string]));
        await redis(...commands);
      }
      return reply({ ok: true, persistent });
    }
    const entry: ScoreEntry = {
      name: String(b.name || 'Anonyme').slice(0, 16),
      score: num(b.score, 99999), doors: num(b.doors, 999), clicks: num(b.clicks, 99999),
      walls: num(b.walls, 999), time: num(b.time, 999), date: Date.now(),
    };
    const key = `lg:scores:${b.mode}`;
    await redis(['LPUSH', key, JSON.stringify(entry)], ['LTRIM', key, 0, 499]);
    return reply({ ok: true, persistent });
  } catch {
    return reply({ error: 'Serveur indisponible' }, 500);
  }
}
