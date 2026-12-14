import type { Ctx, ResolvedImage } from './types';
import type { FontKey } from './fonts';
import { mix } from './themes';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]!));
const n = (v: number) => Math.round(v * 100) / 100;

/** Collects <defs> and drawing order for one design. */
export class Scene {
  defs: string[] = [];
  body: string[] = [];
  warnings: string[] = [];
  private i = 0;
  id(prefix = 'd') { return `${prefix}${this.i++}`; }
  add(...parts: string[]) { this.body.push(...parts); }
  warn(msg: string) { if (!this.warnings.includes(msg)) this.warnings.push(msg); }
  svg(w: number, h: number) {
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${this.defs.join('')}</defs>${this.body.join('')}</svg>`;
  }
}

export interface RectOpts { rx?: number; stroke?: string; sw?: number; opacity?: number }

export function rect(x: number, y: number, w: number, h: number, fill: string, o: RectOpts = {}): string {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${o.rx ? ` rx="${n(o.rx)}"` : ''} fill="${fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${n(o.sw ?? 2)}"` : ''}${o.opacity != null ? ` opacity="${o.opacity}"` : ''}/>`;
}

export type Stop = [offset: number, color: string, opacity?: number];

export function linear(c: Ctx, x1: number, y1: number, x2: number, y2: number, stops: Stop[]): string {
  const id = c.s.id('lg');
  c.s.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}">${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`);
  return `url(#${id})`;
}

export function radial(c: Ctx, cx: number, cy: number, r: number, stops: Stop[]): string {
  const id = c.s.id('rg');
  c.s.defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}">${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`);
  return `url(#${id})`;
}

export type Tone = { kind: 'color' } | { kind: 'gray'; contrast?: number } | { kind: 'duo'; dark: string; light: string };

function toneFilter(c: Ctx, tone: Tone): string {
  if (tone.kind === 'color') return '';
  const id = c.s.id('tf');
  const hex = (h: string) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4));
  if (tone.kind === 'gray') {
    const k = tone.contrast ?? 1;
    const o = (1 - k) / 2;
    c.s.defs.push(`<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="${k}" intercept="${o}"/><feFuncG type="linear" slope="${k}" intercept="${o}"/><feFuncB type="linear" slope="${k}" intercept="${o}"/></feComponentTransfer></filter>`);
  } else {
    const [r0, g0, b0] = hex(tone.dark), [r1, g1, b1] = hex(tone.light);
    c.s.defs.push(`<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${r0} ${r1}"/><feFuncG type="table" tableValues="${g0} ${g1}"/><feFuncB type="table" tableValues="${b0} ${b1}"/></feComponentTransfer></filter>`);
  }
  return ` filter="url(#${id})"`;
}

/** Where a picture lands when cropped to cover a box: the focal point decides which part survives. */
export function cover(img: ResolvedImage, bx: number, by: number, bw: number, bh: number) {
  const s = Math.max(bw / img.w, bh / img.h);
  const dw = img.w * s, dh = img.h * s;
  return { x: bx - (dw - bw) * img.fx, y: by - (dh - bh) * img.fy, w: dw, h: dh };
}

/** A stand-in when no picture is supplied, so templates look finished while the copy is being written. */
function placeholder(c: Ctx, x: number, y: number, w: number, h: number, rx: number, tone: Tone) {
  const a = tone.kind === 'duo' ? tone.dark : mix(c.t.bg2, c.t.accent, 0.25);
  const b = tone.kind === 'duo' ? tone.light : mix(c.t.bg2, '#ffffff', 0.18);
  const fill = linear(c, x, y, x + w, y + h, [[0, a], [1, b]]);
  const clip = c.s.id('pc');
  c.s.defs.push(`<clipPath id="${clip}"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}"/></clipPath>`);
  const step = Math.max(w, h) / 9;
  let bars = '';
  for (let i = -h; i < w; i += step) bars += `<path d="M${n(x + i)} ${n(y + h)}L${n(x + i + h)} ${n(y)}" stroke="#fff" stroke-opacity=".07" stroke-width="${n(step / 2.2)}"/>`;
  c.s.add(`<g clip-path="url(#${clip})"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"/>${bars}</g>`);
}

export interface PhotoOpts { rx?: number; tone?: Tone; opacity?: number; id?: string }

/** Draws image field `key` cropped to cover the box. */
export function photo(c: Ctx, key: string, x: number, y: number, w: number, h: number, o: PhotoOpts = {}) {
  const img = c.img(key);
  const tone = o.tone ?? { kind: 'color' };
  const rx = o.rx ?? 0;
  if (!img) { placeholder(c, x, y, w, h, rx, tone); return; }
  const p = cover(img, x, y, w, h);
  const clip = c.s.id('ic');
  c.s.defs.push(`<clipPath id="${clip}"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}"/></clipPath>`);
  c.s.add(`<g clip-path="url(#${clip})"${o.opacity != null ? ` opacity="${o.opacity}"` : ''}><image href="${img.href}" x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="${n(p.h)}" preserveAspectRatio="none"${toneFilter(c, tone)}/></g>`);
}

/** Logo/picture fitted inside a box without cropping. Returns the drawn width. */
export function contain(c: Ctx, key: string, x: number, y: number, maxW: number, maxH: number, align: 'start' | 'end' = 'start'): number {
  const img = c.img(key);
  if (!img) return 0;
  const s = Math.min(maxW / img.w, maxH / img.h);
  const w = img.w * s, h = img.h * s;
  const px = align === 'start' ? x : x - w;
  c.s.add(`<image href="${img.href}" x="${n(px)}" y="${n(y + (maxH - h) / 2)}" width="${n(w)}" height="${n(h)}"/>`);
  return w;
}

/** Brand lockup: the uploaded logo when there is one, otherwise an initial in a rounded tile + the name. */
export function brandMark(c: Ctx, x: number, y: number, h: number, o: { ink?: string; tile?: string; tileInk?: string; font?: FontKey; align?: 'start' | 'end' } = {}): number {
  const ink = o.ink ?? c.t.ink;
  const align = o.align ?? 'start';
  if (c.img('brand.logo')) return contain(c, 'brand.logo', x, y, h * 5, h, align);
  const name = (c.brand.name || 'Your Brand').trim();
  const font = o.font ?? 'poppins-700';
  const size = h * 0.72;
  const tw = c.fonts.width(font, name, size);
  const total = h + h * 0.28 + tw;
  const x0 = align === 'start' ? x : x - total;
  c.s.add(rect(x0, y, h, h, o.tile ?? c.t.accent, { rx: h * 0.28 }));
  c.s.add(c.fonts.draw('poppins-800', name.charAt(0).toUpperCase(), x0 + h / 2, y + h / 2 + h * 0.3 * 0.9, h * 0.62, o.tileInk ?? c.t.onAccent, { anchor: 'middle' }));
  c.s.add(c.fonts.draw(font, name, x0 + h * 1.28, y + h / 2 + size * 0.36, size, ink));
  return total;
}

export interface PillOpts { font?: FontKey; size: number; h?: number; padX?: number; fill?: string; stroke?: string; ink: string; align?: 'start' | 'end'; sw?: number }

/** A rounded label/button. x is its left edge (or right edge with align "end"). Returns its width. */
export function pill(c: Ctx, x: number, y: number, label: string, o: PillOpts): number {
  const font = o.font ?? 'poppins-600';
  const tw = c.fonts.width(font, label, o.size);
  const h = o.h ?? o.size * 2.1;
  const padX = o.padX ?? h * 0.55;
  const w = tw + padX * 2;
  const x0 = o.align === 'end' ? x - w : x;
  c.s.add(rect(x0, y, w, h, o.fill ?? 'none', { rx: h / 2, stroke: o.stroke, sw: o.sw ?? 2 }));
  c.s.add(c.fonts.draw(font, label, x0 + w / 2, y + h / 2 + o.size * 0.36, o.size, o.ink, { anchor: 'middle' }));
  return w;
}

export const arrowUpRight = (x: number, y: number, s: number, color: string, sw = 3) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s / 24)})" fill="none" stroke="${color}" stroke-width="${n(sw * 24 / s)}" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M8 7h9v9"/></g>`;

export const check = (x: number, y: number, s: number, color: string, sw = 3) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s / 24)})" fill="none" stroke="${color}" stroke-width="${n(sw * 24 / s)}" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></g>`;
