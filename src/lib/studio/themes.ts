import type { Theme } from './types';

export const THEMES: Theme[] = [
  { id: 'ember', name: 'Ember', bg: '#0a0a0b', bg2: '#2a1206', ink: '#ffffff', muted: '#cfc6bd', accent: '#ff6a1a', accent2: '#ffb347', onAccent: '#140a02' },
  { id: 'signal', name: 'Signal', bg: '#0d0e11', bg2: '#1d1f24', ink: '#ffffff', muted: '#b9bcc4', accent: '#d9252b', accent2: '#0b4f8a', onAccent: '#ffffff' },
  { id: 'cobalt', name: 'Cobalt', bg: '#1535e8', bg2: '#0c1f9a', ink: '#ffffff', muted: '#c8d0ff', accent: '#ff7a1a', accent2: '#ffd166', onAccent: '#ffffff' },
  { id: 'sunburst', name: 'Sunburst', bg: '#2b47c9', bg2: '#dfe44b', ink: '#ffffff', muted: '#d4dbff', accent: '#dfe44b', accent2: '#12206b', onAccent: '#12206b' },
  { id: 'navy', name: 'Navy & orange', bg: '#1b2f9e', bg2: '#0c1a63', ink: '#ffffff', muted: '#cdd5ff', accent: '#ff8a1f', accent2: '#ffffff', onAccent: '#ffffff' },
  { id: 'paper', name: 'Paper', bg: '#ffffff', bg2: '#eef1fb', ink: '#1b2f9e', muted: '#4a5486', accent: '#ff8a1f', accent2: '#1b2f9e', onAccent: '#ffffff' },
  { id: 'emerald', name: 'Emerald', bg: '#04140f', bg2: '#0c4636', ink: '#ffffff', muted: '#b7d8cc', accent: '#3be39b', accent2: '#c6ff6b', onAccent: '#04140f' },
  { id: 'plum', name: 'Plum', bg: '#190a2b', bg2: '#4a1d7a', ink: '#ffffff', muted: '#d7c6ee', accent: '#ff5fa2', accent2: '#ffc4e1', onAccent: '#190a2b' },
  { id: 'newsroom', name: 'Newsroom', bg: '#0b0b0c', bg2: '#1c1c1f', ink: '#ffffff', muted: '#c9c9cf', accent: '#ffe600', accent2: '#e11d1d', onAccent: '#111111' },
  { id: 'verdant', name: 'Verdant', bg: '#12351f', bg2: '#0a2314', ink: '#ffffff', muted: '#cfe9d9', accent: '#35b86b', accent2: '#9be7ba', onAccent: '#ffffff' },
  { id: 'crimson', name: 'Crimson', bg: '#b80a00', bg2: '#6e0600', ink: '#ffffff', muted: '#ffd3cf', accent: '#ffffff', accent2: '#ffcf33', onAccent: '#b80a00' },
  { id: 'royal', name: 'Royal blue', bg: '#0f4bdc', bg2: '#082a8f', ink: '#ffffff', muted: '#cfdcff', accent: '#ffffff', accent2: '#ffd23f', onAccent: '#0b2a86' },
  { id: 'slate', name: 'Slate', bg: '#3b3f57', bg2: '#22253a', ink: '#ffffff', muted: '#c7cae0', accent: '#b30f0f', accent2: '#e8e9f2', onAccent: '#ffffff' },
  { id: 'sand', name: 'Sand', bg: '#d9cdc2', bg2: '#bfae9f', ink: '#5b4a2f', muted: '#7d6c55', accent: '#c4001a', accent2: '#5b4a2f', onAccent: '#ffffff' },
  { id: 'arena', name: 'Arena', bg: '#0d0a2a', bg2: '#2a1670', ink: '#ffffff', muted: '#c6bff0', accent: '#7a5cff', accent2: '#ffcc33', onAccent: '#ffffff' },
];

export const themeById = (id: string): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];

/** Mix two #rrggbb colours. t=0 → a, t=1 → b. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = p(norm(a)), [r2, g2, b2] = p(norm(b));
  const f = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${f(r1, r2)}${f(g1, g2)}${f(b1, b2)}`;
}

export function norm(hex: string): string {
  if (/^#[0-9a-f]{3}$/i.test(hex)) return '#' + [...hex.slice(1)].map((c) => c + c).join('');
  return /^#[0-9a-f]{6}$/i.test(hex) ? hex.toLowerCase() : '#000000';
}

/** Readable text colour (dark or white) for a given background. */
export function inkOn(bg: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(norm(bg).slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 150 ? '#10131a' : '#ffffff';
}

export interface Overrides { bg?: string; accent?: string; accent2?: string; ink?: string }

/** Brand/custom colours win over the preset. Related colours (bg2, onAccent) follow so contrast stays sane. */
export function applyOverrides(t: Theme, o?: Overrides | null): Theme {
  if (!o) return t;
  const out = { ...t };
  if (o.bg) { out.bg = norm(o.bg); out.bg2 = mix(out.bg, inkOn(out.bg) === '#ffffff' ? '#000000' : '#ffffff', 0.35); }
  if (o.accent) { out.accent = norm(o.accent); out.onAccent = inkOn(out.accent); }
  if (o.accent2) out.accent2 = norm(o.accent2);
  if (o.ink) out.ink = norm(o.ink);
  return out;
}
