// Small drawing helpers shared by the newer template families.
import type { Ctx } from '../types';
import { cover, photo, rect } from '../scene';

export const r2 = (v: number) => Math.round(v * 100) / 100;

/** Filled polygon. */
export function poly(pts: [number, number][], fill: string, opacity?: number): string {
  return `<path d="M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}Z" fill="${fill}"${opacity != null ? ` fill-opacity="${opacity}"` : ''}/>`;
}

/** Picture cropped to a box and blurred (used as an atmospheric backdrop). Falls back to the placeholder when empty. */
export function blurPhoto(c: Ctx, key: string, x: number, y: number, w: number, h: number, blur: number) {
  const img = c.img(key);
  if (!img) { photo(c, key, x, y, w, h); return; }
  const grow = blur * 3;
  const p = cover(img, x - grow, y - grow, w + grow * 2, h + grow * 2);
  const clip = c.s.id('bc'), f = c.s.id('bf');
  c.s.defs.push(`<clipPath id="${clip}"><rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}"/></clipPath><filter id="${f}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${r2(blur)}"/></filter>`);
  c.s.add(`<g clip-path="url(#${clip})"><image href="${img.href}" x="${r2(p.x)}" y="${r2(p.y)}" width="${r2(p.w)}" height="${r2(p.h)}" preserveAspectRatio="none" filter="url(#${f})"/></g>`);
}

/** Open a clip group. Always pair with c.s.add('</g>'). */
export function clipCircle(c: Ctx, cx: number, cy: number, r: number) {
  const id = c.s.id('cc');
  c.s.defs.push(`<clipPath id="${id}"><circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}"/></clipPath>`);
  c.s.add(`<g clip-path="url(#${id})">`);
}

export function clipRect(c: Ctx, x: number, y: number, w: number, h: number, rx = 0) {
  const id = c.s.id('cr');
  c.s.defs.push(`<clipPath id="${id}"><rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(rx)}"/></clipPath>`);
  c.s.add(`<g clip-path="url(#${id})">`);
}

export const arrowRight = (x: number, y: number, s: number, color: string, sw = 3) =>
  `<g transform="translate(${r2(x)} ${r2(y)}) scale(${r2(s / 24)})" fill="none" stroke="${color}" stroke-width="${r2((sw * 24) / s)}" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6"/></g>`;

const ICONS: Record<string, string> = {
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3 3.2 15 0 18M12 3c-3.2 3-3.2 15 0 18"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r=".7"/>',
  play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
};

export type IconName = keyof typeof ICONS;

export function icon(name: IconName, x: number, y: number, size: number, color: string, sw = 2) {
  const fill = name === 'play' ? color : 'none';
  return `<g transform="translate(${r2(x)} ${r2(y)}) scale(${r2(size / 24)})" fill="${fill}" stroke="${color}" stroke-width="${r2((sw * 24) / size)}" stroke-linecap="round" stroke-linejoin="round" style="color:${color}">${ICONS[name]}</g>`;
}

/** Wide rounded quote mark, drawn as two ticks. */
export function quoteMark(x: number, y: number, size: number, fill: string) {
  const w = size * 0.34, h = size;
  const tick = (ox: number) => `<path d="M${r2(ox)} ${r2(y)}h${r2(w)}l${r2(-w * 0.55)} ${r2(h)}h${r2(-w * 0.62)}z" fill="${fill}"/>`;
  return tick(x) + tick(x + w * 1.45);
}

/** "THE NEWS / MEDIA" style plate: skewed black label over a coloured strip. Uses the logo when there is one. */
export function brandPlate(c: Ctx, x: number, y: number, h: number, o: { bg?: string; strip?: string; ink?: string } = {}): number {
  if (c.img('brand.logo')) {
    const img = c.img('brand.logo')!;
    const s = h / img.h, w = img.w * s;
    c.s.add(`<image href="${img.href}" x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}"/>`);
    return w;
  }
  const name = (c.brand.name || 'Your Brand').trim().toUpperCase();
  const parts = name.split(/\s+/);
  const bottom = parts.length > 1 ? parts.pop()! : '';
  const top = parts.join(' ');
  const size = h * 0.4;
  const font = 'redhat-900' as const;
  const tw = Math.max(c.fonts.width(font, top, size), c.fonts.width(font, bottom, size * 0.9)) + h * 0.5;
  const sk = h * 0.14;
  const row = bottom ? h / 2 : h;
  c.s.add(`<path d="M${r2(x + sk)} ${r2(y)}H${r2(x + tw + sk)}L${r2(x + tw)} ${r2(y + row)}H${r2(x)}Z" fill="${o.bg ?? '#000'}"/>`);
  c.s.add(c.fonts.draw(font, top, x + tw / 2 + sk / 2, y + row / 2 + size * 0.36, size, o.ink ?? '#fff', { anchor: 'middle', skew: 9 }));
  if (bottom) {
    const bw = c.fonts.width(font, bottom, size * 0.9) + h * 0.5;
    c.s.add(`<path d="M${r2(x + sk * 0.6)} ${r2(y + row)}H${r2(x + bw + sk * 0.6)}L${r2(x + bw)} ${r2(y + h)}H${r2(x - sk * 0.4)}Z" fill="${o.strip ?? '#e11d1d'}"/>`);
    c.s.add(c.fonts.draw(font, bottom, x + bw / 2 + sk * 0.3, y + row + row / 2 + size * 0.9 * 0.36, size * 0.9, '#fff', { anchor: 'middle', skew: 9 }));
  }
  return tw + sk;
}

/** Split "a\nb" copy into trimmed non-empty lines. */
export const lines = (t: string, max = 99) => (t || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, max);

export { rect };
