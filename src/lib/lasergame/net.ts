// Appels réseau côté navigateur, avec repli local pour les scores.
import type { Mode, PlayerState, Room, RoomSnapshot, ScoreEntry, ThemeKey } from './types';

async function api<T>(url: string, data?: unknown): Promise<T> {
  const r = await fetch(url, data
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
    : { cache: 'no-store' });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) {
    const base = json.error || `Serveur indisponible (${r.status})`;
    throw new Error(json.details ? `${base} : ${json.details}` : base);
  }
  return json as T;
}

export const createRoom = (kind: 'solo' | 'online', theme: ThemeKey) => api<Room>('/api/room', { action: 'create', kind, theme });
export const joinRoom = (code: string) => api<Room>('/api/room', { action: 'join', code });
export const syncRoom = (room: Room, state: PlayerState) =>
  api<RoomSnapshot>('/api/room', { action: 'sync', code: room.code, token: room.token, slot: room.slot, state });
export const watchRoom = (code: string) => api<RoomSnapshot>(`/api/room?code=${encodeURIComponent(code)}`);

function localScores(): Partial<Record<Mode, ScoreEntry[]>> {
  try { return JSON.parse(localStorage.getItem('lg-scores') || '{}'); } catch { return {}; }
}

export async function saveScore(mode: Mode, entry: Omit<ScoreEntry, 'date'>) {
  try {
    const all = localScores();
    (all[mode] ??= []).push({ ...entry, date: Date.now() });
    localStorage.setItem('lg-scores', JSON.stringify(all));
  } catch { /* stockage indisponible */ }
  return api<{ persistent: boolean }>('/api/scores', { mode, ...entry });
}

export async function deleteScore(mode: Mode, entry: ScoreEntry): Promise<void> {
  // Supprime d'abord la partie de cet appareil pour que l'interface réagisse immédiatement.
  try {
    const all = localScores();
    all[mode] = (all[mode] ?? []).filter((saved) => !(
      saved.name === entry.name && saved.score === entry.score && saved.doors === entry.doors &&
      saved.clicks === entry.clicks && saved.walls === entry.walls && saved.time === entry.time &&
      saved.date === entry.date
    ));
    localStorage.setItem('lg-scores', JSON.stringify(all));
  } catch { /* Le serveur peut tout de même supprimer le score distant. */ }

  // Supprime aussi une occurrence équivalente du classement serveur, si disponible.
  await api<{ ok: boolean }>('/api/scores', { action: 'delete', mode, ...entry });
}

export async function loadScores(mode: Mode): Promise<{ scores: ScoreEntry[]; persistent?: boolean; offline?: boolean }> {
  const local = localScores()[mode] ?? [];
  try {
    const remote = await api<{ scores: ScoreEntry[]; persistent?: boolean }>(`/api/scores?mode=${mode}`);

    // Fusionne les scores du serveur et de cet appareil sans afficher deux fois
    // une même partie enregistrée localement puis envoyée au serveur.
    const merged = [...local];
    for (const entry of remote.scores ?? []) {
      const duplicate = merged.some((saved) =>
        saved.name === entry.name &&
        saved.score === entry.score &&
        saved.doors === entry.doors &&
        saved.clicks === entry.clicks &&
        saved.walls === entry.walls &&
        saved.time === entry.time &&
        Math.abs(saved.date - entry.date) < 30_000
      );
      if (!duplicate) merged.push(entry);
    }
    merged.sort((a, b) => b.date - a.date);
    return { scores: merged, persistent: remote.persistent };
  } catch {
    return { scores: local, offline: true };
  }
}
