import type { Ctx } from '../types';
import { arrowUpRight, linear, photo, pill, rect } from '../scene';
import { mix } from '../themes';
import { layout, draw } from '../typeset';

/** Photo tinted with the theme: shadows go deep, highlights go to a lighter tint of the brand colour. */
export function duoPhoto(c: Ctx, key: string, x: number, y: number, w: number, h: number, rx = 0) {
  photo(c, key, x, y, w, h, { rx, tone: { kind: 'duo', dark: mix(c.t.bg, '#000000', 0.45), light: mix(c.t.bg, '#ffffff', 0.5) } });
}

/** Small white date tag, top right. */
export function dateChip(c: Ctx, text: string, right: number, y: number, size: number) {
  const label = (text || '').trim().toUpperCase();
  if (!label) return;
  const font = 'poppins-600';
  const tw = c.fonts.width(font, label, size);
  const padX = size * 0.7, h = size * 2;
  c.s.add(rect(right - tw - padX * 2, y, tw + padX * 2, h, '#ffffff', { rx: size * 0.22 }));
  c.s.add(c.fonts.draw(font, label, right - padX, y + h / 2 + size * 0.36, size, mix(c.t.bg, '#000000', 0.55), { anchor: 'end' }));
}

/** Footer: dark button + website. */
export function footerCta(c: Ctx, label: string, url: string, x: number, baseline: number, k: number, ink = c.t.ink) {
  const lab = (label || '').trim();
  const u = (url || c.brand.url || '').trim();
  let cx = x;
  if (lab) {
    const bw = pill(c, cx, baseline - 40 * k, lab, { size: 22 * k, h: 56 * k, fill: 'rgba(6,10,34,.92)', ink: '#fff', font: 'poppins-600' });
    cx += bw + 22 * k;
  }
  if (u) c.s.add(c.fonts.draw('poppins-600', u, cx, baseline - 4 * k, 21 * k, ink));
}

/** Parse "a | b | c" lines into rows. */
export function rows(text: string, max: number): string[][] {
  return (text || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, max).map((l) => l.split('|').map((p) => p.trim()));
}

export { arrowUpRight, layout, draw, linear };
