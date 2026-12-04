// Salons en ligne : synchronisation par requêtes HTTP courtes.
import { randomInt, randomUUID } from 'node:crypto';
import type { RoomSnapshot } from '@/lib/lasergame/types';
import { redis, reply, readBody, persistent } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

const TTL = 900;
const key = (code: string, part: string) => `lg:room:${code}:${part}`;
const clean = (c: unknown) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const parse = (s: unknown) => {
  if (s === null || s === undefined || s === '') return null;
  return typeof s === 'string' ? JSON.parse(s) : s;
};

async function snapshot(code: string): Promise<RoomSnapshot | null> {
  const [meta, p0, p1, start] = await redis(
    ['GET', key(code, 'meta')], ['GET', key(code, 'p0')], ['GET', key(code, 'p1')], ['GET', key(code, 'start')],
  );
  if (!meta) return null;
  const m = parse(meta);
  return {
    seed: m.seed, theme: m.theme, kind: m.kind,
    startAt: m.kind === 'solo' ? m.created : Number(start) || 0,
    players: [parse(p0), parse(p1)], now: Date.now(),
  };
}

export async function GET(req: Request) {
  try {
    const snap = await snapshot(clean(new URL(req.url).searchParams.get('code')));
    return snap ? reply(snap) : reply({ error: 'Salon introuvable' }, 404);
  } catch (error) {
    console.error('ERREUR API ROOM GET:', error);
    return reply({
      error: 'Serveur indisponible',
      details: error instanceof Error ? error.message : String(error),
    }, 500);
  }
}

export async function POST(req: Request) {
  try {
    // Sur Vercel, la mémoire locale n'est pas partagée entre les fonctions serverless.
    // Redis/Upstash est donc requis pour que les liens de salon soient accessibles aux amis.
    if (process.env.VERCEL && !persistent) {
      return reply({ error: 'La diffusion en ligne nécessite une base Upstash Redis connectée au projet Vercel.' }, 503);
    }
    const b = await readBody(req);

    if (b.action === 'create') {
      const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const code = Array.from({ length: 5 }, () => abc[randomInt(abc.length)]).join('');
      const token = randomUUID();
      const meta = {
        seed: randomInt(1e9), theme: String(b.theme || 'musee').slice(0, 12),
        kind: b.kind === 'solo' ? 'solo' : 'online', created: Date.now(),
      };
      await redis(['SET', key(code, 'meta'), JSON.stringify(meta), 'EX', TTL], ['SET', key(code, 't0'), token, 'EX', TTL]);
      return reply({ code, token, slot: 0, ...meta });
    }

    const code = clean(b.code);

    if (b.action === 'join') {
      const snap = await snapshot(code);
      if (!snap || snap.kind !== 'online') return reply({ error: 'Salon introuvable' }, 404);
      const token = randomUUID();
      const [ok] = await redis(['SET', key(code, 't1'), token, 'NX', 'EX', TTL]);
      if (!ok) return reply({ error: 'Salon complet' }, 409);
      await redis(['SET', key(code, 'start'), String(Date.now() + 4000), 'EX', TTL]);
      return reply({ code, token, slot: 1, seed: snap.seed, theme: snap.theme });
    }

    if (b.action === 'sync') {
      const slot = b.slot === 1 ? 1 : 0;
      const [token, metaRaw] = await redis(['GET', key(code, 't' + slot)], ['GET', key(code, 'meta')]);
      if (!token || token !== b.token || !metaRaw) return reply({ error: 'Accès refusé ou salon expiré' }, 403);
      const state = JSON.stringify(b.state || {});
      if (state.length > 6000) return reply({ error: 'Trop volumineux' }, 413);
      // Renouvelle la durée de vie du salon tant qu'un joueur est connecté.
      await redis(
        ['SET', key(code, 'p' + slot), state, 'EX', TTL],
        ['SET', key(code, 'meta'), metaRaw, 'EX', TTL],
        ['SET', key(code, 't' + slot), token, 'EX', TTL],
      );
      return reply(await snapshot(code));
    }

    return reply({ error: 'action' }, 400);
   } catch (error) {
    console.error('ERREUR API ROOM:', error);

    return reply({
      error: 'Serveur indisponible',
      details: error instanceof Error ? error.message : String(error),
    }, 500);
  }
}
