'use client';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { deleteScore, loadScores } from '@/lib/lasergame/net';
import { MODES, type Mode, type ScoreEntry } from '@/lib/lasergame/types';
import Icon, { type IconName } from './Icon';
import { Button } from './ui';

type SortKey = 'score' | 'doors' | 'clicks' | 'walls' | 'time';
const MODE_ICONS: Record<Mode, IconName> = { solo: 'user', bots: 'bot', duo: 'users', online: 'globe' };
const MODE_NAMES: Record<Mode, string> = { solo: 'Solo', bots: 'Bots', duo: '2 joueurs', online: 'En ligne' };
const SORTS: Record<SortKey, [label: string, direction: 1 | -1]> = {
  score: ['Meilleur score', -1], doors: ['Plus de portes', -1], clicks: ['Moins d’actions', 1],
  walls: ['Plus de murs', -1], time: ['Plus rapide', 1],
};

export default function LeaderboardScreen({ initialMode, onBack }: { initialMode: Mode; onBack: () => void }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [sort, setSort] = useState<SortKey>('score');
  const [data, setData] = useState<Awaited<ReturnType<typeof loadScores>> | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ScoreEntry | null>(null);

  useEffect(() => {
    let active = true;
    setData(null);
    loadScores(mode).then((d) => { if (active) setData(d); });
    return () => { active = false; };
  }, [mode]);

  const all: ScoreEntry[] = data?.scores ?? [];
  const rowKey = (s: ScoreEntry) => `${s.date}-${s.name}-${s.score}-${s.doors}-${s.clicks}-${s.walls}-${s.time}`;
  const removeScore = async (entry: ScoreEntry) => {
    const key = rowKey(entry);
    if (deleting) return;
    setDeleting(key);
    try {
      await deleteScore(mode, entry);
      setData((current) => current ? { ...current, scores: current.scores.filter((s) => rowKey(s) !== key) } : current);
    } catch {
      // Le score local est déjà supprimé ; indique que la suppression distante n'a pas abouti.
      setData((current) => current ? { ...current, scores: current.scores.filter((s) => rowKey(s) !== key), offline: true } : current);
    } finally {
      setDeleting(null);
      setPendingDelete(null);
    }
  };
  const list = [...all].sort((a, b) => (a[sort] - b[sort]) * SORTS[sort][1] || b.score - a.score).slice(0, 20);
  const unit = sort === 'time' ? ' s' : '';
  const stats: [string, number | string][] = [
    ['Meilleur score', all.length ? Math.max(...all.map((s) => s.score)) : '–'],
    ['Victoires classées', all.length],
    ['Joueurs', new Set(all.map((s) => s.name)).size],
    ['Portes franchies', all.reduce((n, s) => n + s.doors, 0)],
  ];
  const note = !data ? 'Chargement…'
    : data.offline ? 'Hors ligne : scores de cet appareil'
    : !all.length ? 'Aucun score : à toi d’ouvrir le bal !'
    : data.persistent ? '' : '';

  return (
    <div id="board" className="screen leaderboard-screen">
      <motion.header
        className="leaderboard-hero"
        initial={{ opacity: 0, y: -22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 20 }}
      >
        <motion.div
          className="leaderboard-trophy"
          animate={{ y: [0, -7, 0], rotate: [0, -4, 4, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Icon name="trophy" size={30} />
        </motion.div>
        <span className="leaderboard-eyebrow">LASERGAME EVOLUTION</span>
        <h2>Hall of Fame</h2>
        <p>Les meilleurs pilotes du labyrinthe néon</p>
        <motion.div
          className="leaderboard-scanline"
          animate={{ x: ['-110%', '110%'] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'linear' }}
        />
      </motion.header>

      <section className="leaderboard-controls" aria-label="Filtres du classement">
        <div className="leaderboard-section-label"><Icon name="layers" size={15} /> MODES DE JEU</div>
        <div className="row leaderboard-chips">
          {MODES.map((m) => <Button key={m} icon={MODE_ICONS[m]} className={`chip${m === mode ? ' on' : ''}`} onClick={() => setMode(m)}>{MODE_NAMES[m]}</Button>)}
        </div>
        <div className="leaderboard-section-label"><Icon name="sort" size={15} /> CLASSER PAR</div>
        <div className="row leaderboard-chips leaderboard-sort-chips">
          {(Object.keys(SORTS) as SortKey[]).map((k) => <Button key={k} tone="pink" className={`chip${k === sort ? ' on' : ''}`} onClick={() => setSort(k)}>{SORTS[k][0]}</Button>)}
        </div>
      </section>

      <p className="msg leaderboard-note" role="status">{note}</p>

      <section className="stats leaderboard-stats" aria-label="Statistiques du classement">
        {stats.map(([label, value], i) => (
          <motion.div
            key={label}
            className="leaderboard-stat"
            initial={{ opacity: 0, y: 18, scale: .94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: i * .08, type: 'spring', stiffness: 190 }}
          >
            <span>{label}</span>
            <b>{value}</b>
          </motion.div>
        ))}
      </section>

      <section className="leaderboard-podium-wrap" aria-label="Podium des meilleurs joueurs">
        <div className="leaderboard-section-heading">
          <span className="leaderboard-section-label"><Icon name="crown" size={15} /> PODIUM DES CHAMPIONS</span>
          <span className="leaderboard-live-dot">TOP 3</span>
        </div>
        {list.length ? (
          <div id="podium" className="leaderboard-podium">
            {[1, 0, 2].filter((i) => list[i]).map((i) => (
              <motion.div
                key={`${mode}-${sort}-${i}`}
                className={`podium-place podium-place-${i + 1}`}
                initial={{ height: 0, opacity: 0, y: 30 }}
                animate={{ height: [130, 108, 94][i], opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 170, damping: 18, delay: i * .13 }}
                layout
              >
                <span className="podium-medal">{['🥇', '🥈', '🥉'][i]}</span>
                <strong className="podium-name">{list[i].name}</strong>
                <b className="podium-score">{list[i][sort]}{unit}</b>
                <small>{list[i].score} pts</small>
              </motion.div>
            ))}
          </div>
        ) : (
          <motion.div className="leaderboard-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Icon name="trophy" size={30} />
            <strong>Le podium attend ses champions</strong>
            <span>Termine une partie pour inscrire ton nom ici.</span>
          </motion.div>
        )}
      </section>

      <section className="leaderboard-table-card">
        <div className="leaderboard-section-heading">
          <div>
            <span className="leaderboard-section-label"><Icon name="list" size={15} /> CLASSEMENT GÉNÉRAL</span>
            <h3>Les pilotes</h3>
          </div>
          <span className="leaderboard-count">{all.length} score{all.length > 1 ? 's' : ''}</span>
        </div>
        <div className="tablewrap leaderboard-table-wrap">
          <table className="leaderboard-table">
            <thead>
              <tr>{['Rang', 'Pilote', 'Score', 'Portes', 'Actions', 'Murs', 'Temps', ''].map((h, i) => <th key={`${h}-${i}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {list.map((s, i) => (
                  <motion.tr
                    layout
                    key={rowKey(s)}
                    initial={{ opacity: 0, x: -22 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 35, scale: .96 }}
                    transition={{ delay: i * .025, duration: .24 }}
                    className={i < 3 ? `leaderboard-row top-row top-row-${i + 1}` : 'leaderboard-row'}
                  >
                    <td><span className="rank-pill">{i < 3 ? ['🥇', '🥈', '🥉'][i] : `#${i + 1}`}</span></td>
                    <td className="pilot-cell"><span className="pilot-avatar">{s.name.slice(0, 1).toUpperCase()}</span><strong>{s.name}</strong></td>
                    <td className="score-cell">{s.score.toLocaleString('fr-FR')}</td><td>{s.doors}</td><td>{s.clicks}</td><td>{s.walls}</td><td>{s.time} s</td>
                    <td><Button icon="trash" tone="red" className="score-delete" aria-label={`Supprimer le score de ${s.name}`} title="Supprimer ce score" disabled={Boolean(deleting)} onClick={() => setPendingDelete(s)} /></td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {!list.length && <div className="leaderboard-table-empty">Aucun résultat pour ce mode.</div>}
        </div>
      </section>

      <Button icon="back" tone="violet" onClick={onBack}>Retour au menu</Button>

      <AnimatePresence>
        {pendingDelete && (
          <motion.div
            className="delete-dialog-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setPendingDelete(null); }}
          >
            <motion.div
              className="delete-dialog"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-dialog-title"
              aria-describedby="delete-dialog-description"
              initial={{ opacity: 0, y: 28, scale: 0.88, rotateX: -8 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, y: 16, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            >
              <motion.div
                className="delete-dialog-icon"
                initial={{ scale: 0, rotate: -35 }}
                animate={{ scale: 1, rotate: [0, -8, 8, 0] }}
                transition={{ delay: 0.08, duration: 0.45 }}
              >
                <Icon name="trash" size={30} />
              </motion.div>
              <span className="delete-dialog-kicker">ACTION IRRÉVERSIBLE</span>
              <h3 id="delete-dialog-title">Supprimer ce score ?</h3>
              <p id="delete-dialog-description">
                Le score de <strong>{pendingDelete.name}</strong> ({pendingDelete.score} points) sera supprimé du classement de cet appareil.
              </p>
              <div className="delete-dialog-actions">
                <Button tone="violet" icon="close" disabled={Boolean(deleting)} onClick={() => setPendingDelete(null)}>Annuler</Button>
                <Button tone="red" icon="trash" disabled={Boolean(deleting)} onClick={() => void removeScore(pendingDelete)}>
                  {deleting ? 'Suppression…' : 'Oui, supprimer'}
                </Button>
              </div>
              <small>Cette action ne peut pas être annulée.</small>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
