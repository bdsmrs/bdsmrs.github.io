/* Couleurs des pages sports et projets.
   Les palettes ci-dessous ont été réglées à la main. Si les couleurs changent dans le CMS,
   une palette est calculée automatiquement à partir du fond et de l'accent. */
import { hexColor } from './util.js?v=4605ac6987';

const DEFAULT_BG = '#0a0f2e';
const DEFAULT_ACCENT = '#86a0ff';

const THEME_PRESETS = {
  fighters: { '--bg': '#0e0d10', '--ink': '#fff', '--mute': '#cbc5c7', '--card': 'rgba(255,255,255,.07)', '--line':
    'rgba(220,26,53,.38)', '--acc': '#dc1a35', '--on': '#fff' },
  pistards: { '--bg': '#13233f', '--ink': '#f7f1de', '--mute': '#bfc7d8', '--card': 'rgba(247,241,222,.07)',
    '--line': 'rgba(247,241,222,.17)', '--acc': '#f3c13a' },
  coupe: { '--bg': '#0f2557', '--ink': '#fff', '--mute': '#bdd0f2', '--card': 'rgba(255,255,255,.08)', '--line':
    'rgba(255,255,255,.2)', '--acc': '#8fc1ff' },
  xp: { '--bg': '#0b0b0d', '--ink': '#fff', '--mute': '#c9c9cf', '--card': '#17171b', '--line':
    '#432822', '--acc': '#ee5a3c' },
  vdk: { '--bg': '#0a1647', '--ink': '#fff', '--mute': '#bcc6ee', '--card': '#13235f', '--line': '#2f4596', '--acc':
    '#e0343c', '--on': '#fff' },
  swd: { '--bg': '#2a6f9c', '--ink': '#fff', '--mute': '#d3e6f4', '--card': 'rgba(255,255,255,.13)', '--line':
    'rgba(255,255,255,.3)', '--acc': '#f4d98d', '--on': '#0a0f2e' },
  tc: { '--bg': '#0a1f7a', '--ink': '#fff', '--mute': '#c3ccf2', '--card': '#112a9a', '--line':
    '#3a55c8', '--acc': '#fff' },
  phoc: { '--bg': '#0c2d6e', '--ink': '#fff', '--mute': '#cddcff', '--card': 'rgba(255,255,255,.09)', '--line':
    'rgba(160,190,255,.32)', '--acc': '#8fb8ff', '--on': '#0c2d6e' },
  fanfare: { '--bg': '#151c44', '--ink': '#fff', '--mute': '#d2d8f2', '--card': 'rgba(255,255,255,.1)', '--line':
    'rgba(255,255,255,.26)', '--acc': '#fff', '--on': '#151c44' },
  cagos: { '--bg': '#111318', '--ink': '#fff', '--mute': '#c5c9d4', '--card': 'rgba(255,255,255,.07)', '--line':
    'rgba(80,110,220,.4)', '--acc': '#3d63d8', '--on': '#fff' },
};

/* Couleur de chaque projet dans l'agenda (bds et all = tout le BDS). */
const AGENDA_COLORS = { all: DEFAULT_ACCENT, bds: DEFAULT_ACCENT, tc: '#5b86ff', xp: '#ee5a3c', swd: '#f4c95d', phoc:
  '#8fb8ff', fanfare: '#b9c4ff', cagos: '#6f8fe8' };
const customAgendaColors = {};

export const agendaColor = (owner) => customAgendaColors[owner] || AGENDA_COLORS[owner] || DEFAULT_ACCENT;

/** Palette d'une page à partir des couleurs du CMS ({ fond, accent }) ; null = couleurs du site. */
export function themeFromColors(id, colors) {
  const bg = hexColor(colors && colors.fond);
  const accent = hexColor(colors && colors.accent);
  const preset = THEME_PRESETS[id] || null;
  if (!bg && !accent) return preset;
  const b = bg || DEFAULT_BG;
  const a = accent || DEFAULT_ACCENT;
  if (preset && (!bg || hexColor(preset['--bg']) === b.toLowerCase()) && (!accent ||
    hexColor(preset['--acc']) === a.toLowerCase())) return preset;
  const n = parseInt(b.slice(1), 16);
  const luminance = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  customAgendaColors[id] = a;
  return luminance < 0.6
    ? { '--bg': b, '--ink': '#fff', '--mute': 'rgba(255,255,255,.75)', '--card': 'rgba(255,255,255,.08)', '--line':
      'rgba(255,255,255,.2)', '--acc': a, '--on': parseInt(a.slice(1), 16) >> 16 > 200 ? '#0a0f2e' : '#fff' }
    : { '--bg': b, '--ink': '#0a0f2e', '--mute': 'rgba(10,15,46,.7)', '--card': 'rgba(255,255,255,.6)', '--line':
      'rgba(10,15,46,.15)', '--acc': a, '--on': '#fff' };
}

/** Applique une palette (ou la retire si theme est null) sur un élément. */
export function applyTheme(el, theme) {
  el.removeAttribute('style');
  if (theme) for (const name in theme) el.style.setProperty(name, theme[name]);
}
