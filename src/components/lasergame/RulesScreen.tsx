'use client';
import { motion } from 'framer-motion';
import { Button } from './ui';

const RULES = [
  'Atteins la sortie avant 180 s. Sans sortie, aucun score n’est classé.',
  'Franchis un maximum de portes. Leur apparence ne dit pas la vérité.',
  'Certaines portes se rechargent avec un autre effet. Toutes les 30 s, une mutation rebat les cartes.',
  'Tire sur les murs fissurés pour ouvrir un raccourci. Tirer sur un mur solide coûte 3 s.',
  'L’ordre des couleurs de portes cache des secrets…',
];

const CONTROLS = [
  { player: 'Joueur 1', keys: ['Z', 'Q', 'S', 'D', 'Espace'], detail: 'Déplacement et tir' },
  { player: 'Joueur 2', keys: ['↑', '←', '↓', '→', 'Entrée'], detail: 'Même écran : déplacement et tir' },
  { player: 'Solo', keys: ['Flèches', 'Échap'], detail: 'Les flèches fonctionnent aussi ; Échap met en pause hors ligne' },
];

export default function RulesScreen({ onBack }: { onBack: () => void }) {
  return (
    <div id="rules" className="screen rules-screen">
      <motion.header
        className="rules-hero"
        initial={{ opacity: 0, y: -24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 180, damping: 20 }}
      >
        <motion.div
          className="rules-hero-icon"
          animate={{ y: [0, -6, 0], rotate: [0, -5, 5, 0] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          ⚡
        </motion.div>
        <span className="rules-eyebrow">GUIDE DU PILOTE · AVANT LE DÉPART</span>
        <h2>Règles du jeu</h2>
        <p>Maîtrise le labyrinthe, découvre les portes et atteins la sortie avant la fin du chrono.</p>
        <div className="rules-hero-line" />
      </motion.header>

      <motion.section
        className="rules-panel"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.12 } } }}
        aria-labelledby="rules-list-title"
      >
        <div className="rules-section-heading">
          <span className="rules-section-index">01</span>
          <div>
            <span className="rules-section-kicker">OBJECTIF & STRATÉGIE</span>
            <h3 id="rules-list-title">Règles en 20 secondes</h3>
          </div>
        </div>
        <div className="rules-grid">
          {RULES.map((rule, index) => (
            <motion.article
              key={rule}
              className="rule-card"
              variants={{
                hidden: { opacity: 0, y: 22, scale: 0.96 },
                show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 220, damping: 22 } },
              }}
              whileHover={{ y: -5, scale: 1.015 }}
            >
              <span className="rule-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="rule-symbol">{['🏁', '🚪', '🧬', '💥', '🎨'][index]}</span>
              <p>{rule}</p>
            </motion.article>
          ))}
        </div>
      </motion.section>

      <motion.section
        className="rules-panel controls-panel"
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.45 }}
        aria-labelledby="controls-title"
      >
        <div className="rules-section-heading">
          <span className="rules-section-index controls-index">02</span>
          <div>
            <span className="rules-section-kicker">COMMANDES CLAVIER</span>
            <h3 id="controls-title">Prends le contrôle</h3>
          </div>
        </div>
        <div className="controls-grid">
          {CONTROLS.map((control, index) => (
            <motion.article
              className="control-card"
              key={control.player}
              initial={{ opacity: 0, x: index % 2 ? 18 : -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.42 + index * 0.1 }}
            >
              <div className="control-card-top">
                <strong>{control.player}</strong>
                <span>{control.detail}</span>
              </div>
              <div className="key-row">
                {control.keys.map((key) => <kbd key={key}>{key}</kbd>)}
              </div>
            </motion.article>
          ))}
        </div>
      </motion.section>

      <motion.div
        className="rules-footer"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.65 }}
      >
        <span>Comprendre bien les regles du jeux</span>
        <Button icon="back" tone="violet" onClick={onBack}>Retour au menu</Button>
      </motion.div>
    </div>
  );
}
