
// Appels réseau côté navigateur pour la gestion des scores.
import type { Mode, ScoreEntry } from './types';

// Envoie une requête à l'API.
async function api<T>(url: string, data?: unknown): Promise<T> {
  const r = await fetch(url, data
    ? {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }
    : { cache: 'no-store' });

  const json = await r.json().catch(() => ({}));

  if (!r.ok) {
    const base = json.error || `Serveur indisponible (${r.status})`;
    throw new Error(json.details ? `${base} : ${json.details}` : base);
  }

  return json as T;
}

// Récupère les scores enregistrés sur cet appareil.
function localScores(): Partial<Record<Mode, ScoreEntry[]>> {
  try {
    return JSON.parse(localStorage.getItem('lg-scores') || '{}');
  } catch {
    return {};
  }
}

// Enregistre un nouveau score.
export async function saveScore(
  mode: Mode,
  entry: Omit<ScoreEntry, 'date'>
) {
  try {
    const all = localScores();
    (all[mode] ??= []).push({ ...entry, date: Date.now() });
    localStorage.setItem('lg-scores', JSON.stringify(all));
  } catch {
    // Stockage local indisponible.
  }

  return api<{ persistent: boolean }>('/api/scores', { mode, ...entry });
}

// Supprime un score.
export async function deleteScore(
  mode: Mode,
  entry: ScoreEntry
): Promise<void> {
  try {
    const all = localScores();

    all[mode] = (all[mode] ?? []).filter((saved) => !(
      saved.name === entry.name &&
      saved.score === entry.score &&
      saved.doors === entry.doors &&
      saved.clicks === entry.clicks &&
      saved.walls === entry.walls &&
      saved.time === entry.time &&
      saved.date === entry.date
    ));

    localStorage.setItem('lg-scores', JSON.stringify(all));
  } catch {
    // Le serveur peut toujours supprimer le score distant.
  }

  await api<{ ok: boolean }>('/api/scores', {
    action: 'delete',
    mode,
    ...entry,
  });
}

// Charge et fusionne les scores locaux et ceux du serveur.
export async function loadScores(
  mode: Mode
): Promise<{
  scores: ScoreEntry[];
  persistent?: boolean;
  offline?: boolean;
}> {
  const local = localScores()[mode] ?? [];

  try {
    const remote = await api<{
      scores: ScoreEntry[];
      persistent?: boolean;
    }>(`/api/scores?mode=${mode}`);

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

    return {
      scores: merged,
      persistent: remote.persistent,
    };
  } catch {
    return {
      scores: local,
      offline: true,
    };
  }
}
