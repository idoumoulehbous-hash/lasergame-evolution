// Redis (Upstash REST) si configuré, sinon mémoire (développement local).
const URL_ = process.env.UPSTASH_REDIS_REST_URL?.trim();
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

console.log("UPSTASH URL CHECK:", {
  exists: Boolean(URL_),
  startsWithHttps: URL_?.startsWith("https://"),
  endsWithSlash: URL_?.endsWith("/"),
  tokenExists: Boolean(TOKEN),
});
export const persistent = Boolean(URL_ && TOKEN);

type Command = [string, string, ...(string | number)[]];
type Entry = { v: any; exp: number };
const g = globalThis as typeof globalThis & { __lg?: Map<string, Entry> };
const mem = (g.__lg ??= new Map<string, Entry>());

function local([cmd, key, ...a]: Command): any {
  const e = mem.get(key);
  const alive = e && (!e.exp || e.exp > Date.now()) ? e : null;
  if (cmd === 'GET') return alive ? alive.v : null;
  if (cmd === 'SET') {
    if (a.includes('NX') && alive) return null;
    const i = a.indexOf('EX');
    mem.set(key, { v: a[0], exp: i >= 0 ? Date.now() + Number(a[i + 1]) * 1000 : 0 });
    return 'OK';
  }
  if (cmd === 'LPUSH') {
    const list: any[] = alive ? alive.v : [];
    list.unshift(a[0]);
    mem.set(key, { v: list, exp: 0 });
    return list.length;
  }
  if (cmd === 'LTRIM') {
    if (alive) alive.v = alive.v.slice(Number(a[0]), Number(a[1]) + 1);
    return 'OK';
  }
  if (cmd === 'LRANGE') return alive ? alive.v.slice(Number(a[0]), Number(a[1]) + 1) : [];
  if (cmd === 'DEL') { mem.delete(key); return 1; }
  if (cmd === 'RPUSH') {
    const list: any[] = alive ? alive.v : [];
    list.push(a[0]);
    mem.set(key, { v: list, exp: 0 });
    return list.length;
  }
  return null;
}

export async function redis(...cmds: Command[]): Promise<any[]> {
  if (!persistent) return cmds.map(local);
  const r = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(cmds),
    cache: 'no-store',
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return ((await r.json()) as { result: any }[]).map((x) => x.result);
}

export const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function readBody(req: Request): Promise<any> {
  const text = await req.text();
  if (text.length > 20000) throw new Error('too big');
  return text ? JSON.parse(text) : {};
}
