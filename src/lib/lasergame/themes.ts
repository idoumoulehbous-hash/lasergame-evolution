import type { ThemeKey } from './types';

export interface Theme {
  label: string; tagline: string; bg: string; a: string; b: string; c: string;
  floor: string; wall: string; hero: string; exit: string; foe: string; finds: string[];
}

export const THEMES: Record<ThemeKey, Theme> = {
  musee: {
    label: '🏛️ Musée 2046', tagline: 'Traverse le musée des exploits de l’humanité (2006 – 2046)',
    bg: '#0b0718', a: '#22d3ee', b: '#e879f9', c: '#fbbf24', floor: '#120d27', wall: '#3b2a78', hero: '🧑‍🚀', exit: '🚪', foe: '🤖',
    finds: ['le premier smartphone', 'le boson de Higgs', 'l’image d’un trou noir', 'une fusée réutilisable', 'le vaccin à ARN', 'la salle de 2046'],
  },
  explo: {
    label: '🧭 Explorateurs', tagline: 'Survis au labyrinthe de glace avec ton assistant de bord',
    bg: '#06141c', a: '#7dd3fc', b: '#fb923c', c: '#fde68a', floor: '#0c2230', wall: '#2f6f8f', hero: '🧗', exit: '⛺', foe: '🐻‍❄️',
    finds: ['une balise GPS', 'une trousse de secours', 'un duvet polaire', 'une boussole', 'un relevé météo', 'le camp de base'],
  },
  surf: {
    label: '🏄 Surfeurs', tagline: 'Remonte le récif et préserve l’océan',
    bg: '#041722', a: '#2dd4bf', b: '#f472b6', c: '#fde047', floor: '#06283a', wall: '#0e7490', hero: '🏄', exit: '🏝️', foe: '🦈',
    finds: ['une vague parfaite', 'une sonde de température', 'un déchet à trier', 'un banc de poissons', 'un échantillon d’eau', 'la plage propre'],
  },
};
