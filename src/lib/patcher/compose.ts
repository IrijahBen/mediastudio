// Patch composer: picture (or SVG art) + the details to put on it → one SVG the digitizer can sew.
//
// Lettering is outlined with the studio fonts and tagged data-live-text, which the digitizer recognises and sews
// as raised satin columns on top of the fill, the way a digitizer sews type. A dark outline copy sits behind it so
// letters stay readable on a busy photo.

import type { FontKey, FontSet } from '../studio/fonts';

export type PatchShape = 'rect' | 'rounded' | 'circle' | 'oval' | 'shield';
export type PatchFont = 'bold' | 'condensed' | 'serif' | 'round';
export type PatchPlace = 'top' | 'center' | 'bottom' | 'arch-top' | 'arch-bottom';
export type PatchAspect = 'square' | 'portrait' | 'landscape';

export interface PatchLine {
  id: string;
  text: string;
  place: PatchPlace;
  /** Letter height as a percentage of the patch height. */
  size: number;
  color: string;
  outline: string;
  font: PatchFont;
}

export interface PatchDetails {
  aspect: PatchAspect;
  shape: PatchShape;
  background: string;
  fit: 'cover' | 'contain';
  fx: number;
  fy: number;
  /** 0 = keep the photo as is … 4 = very simplified (fewer colours, bolder shapes). */
  detail: number;
  lines: PatchLine[];
}

export const DEFAULT_DETAILS: PatchDetails = {
  aspect: 'square', shape: 'rounded', background: '#1d2a44', fit: 'cover', fx: 0.5, fy: 0.5, detail: 2,
  lines: [],
};

export const newLine = (over: Partial<PatchLine> = {}): PatchLine => ({
  id: Math.random().toString(36).slice(2, 8), text: 'YOUR TEXT', place: 'bottom', size: 12,
  color: '#ffffff', outline: '#111111', font: 'bold', ...over,
});

const FONT: Record<PatchFont, FontKey> = { bold: 'montserrat-900', condensed: 'barlow-800', serif: 'playfair-600', round: 'poppins-800' };
export const PATCH_FONT_LABEL: Record<PatchFont, string> = { bold: 'Heavy sans', condensed: 'Condensed', serif: 'Serif', round: 'Rounded' };

const W = 300;
const ASPECT: Record<PatchAspect, number> = { square: 1, portrait: 1.25, landscape: 0.72 };
const f = (n: number) => Math.round(n * 100) / 100;

export function shapePath(shape: PatchShape, w: number, h: number): string {
  switch (shape) {
    case 'circle': { const r = Math.min(w, h) / 2; return `M${f(w / 2 - r)} ${f(h / 2)}a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0Z`; }
    case 'oval': return `M0 ${f(h / 2)}a${f(w / 2)} ${f(h / 2)} 0 1 0 ${f(w)} 0a${f(w / 2)} ${f(h / 2)} 0 1 0 ${f(-w)} 0Z`;
    case 'shield': return `M0 0H${w}V${f(h * 0.52)}C${w} ${f(h * 0.8)} ${f(w * 0.72)} ${f(h * 0.94)} ${f(w / 2)} ${h}C${f(w * 0.28)} ${f(h * 0.94)} 0 ${f(h * 0.8)} 0 ${f(h * 0.52)}Z`;
    case 'rounded': { const r = Math.min(w, h) * 0.12; return `M${f(r)} 0H${f(w - r)}Q${w} 0 ${w} ${f(r)}V${f(h - r)}Q${w} ${h} ${f(w - r)} ${h}H${f(r)}Q0 ${h} 0 ${f(h - r)}V${f(r)}Q0 0 ${f(r)} 0Z`; }
    default: return `M0 0H${w}V${h}H0Z`;
  }
}

const stroked = (svg: string, color: string, width: number) =>
  svg.replace(/<path /g, `<path stroke="${color}" stroke-width="${f(width)}" stroke-linejoin="round" `);

function lineSvg(fonts: FontSet, ln: PatchLine, w: number, h: number): { outline: string; fill: string } {
  const font = FONT[ln.font];
  const text = ln.text.trim();
  if (!text) return { outline: '', fill: '' };
  const arch = ln.place === 'arch-top' || ln.place === 'arch-bottom';
  let size = (h * ln.size) / 100;
  const limit = (arch ? Math.PI * Math.min(w, h) * 0.34 : w * 0.88);
  const tw = fonts.width(font, text, size);
  if (tw > limit) size *= limit / tw;
  const sw = size * 0.2;
  let fill = '', outline = '';

  if (!arch) {
    const base = ln.place === 'top' ? h * 0.07 + size * 0.9 : ln.place === 'bottom' ? h * 0.93 - size * 0.12 : h / 2 + size * 0.36;
    // Lettering sits inside the shape: bottom text on a shield/circle is pulled in.
    fill = fonts.draw(font, text, w / 2, base, size, ln.color, { anchor: 'middle' });
    outline = stroked(fonts.draw(font, text, w / 2, base, size, ln.outline, { anchor: 'middle' }), ln.outline, sw);
    return { outline, fill };
  }

  const cx = w / 2, cy = h / 2;
  const top = ln.place === 'arch-top';
  const R = Math.min(w, h) / 2 - (top ? size * 1.55 : size * 0.45);
  const widths = [...text].map((ch) => fonts.width(font, ch, size));
  const total = widths.reduce((a, b) => a + b, 0);
  const span = total / R;
  let cum = 0;
  [...text].forEach((ch, i) => {
    const mid = cum + widths[i] / 2; cum += widths[i];
    const a = -span / 2 + mid / R;           // radians from the vertical axis, left → right
    const deg = (a * 180) / Math.PI;
    const px = top ? cx + R * Math.sin(a) : cx + R * Math.sin(a);
    const py = top ? cy - R * Math.cos(a) : cy + R * Math.cos(a);
    const rot = top ? deg : -deg;
    const g = (inner: string) => `<g transform="translate(${f(px)} ${f(py)}) rotate(${f(rot)})">${inner}</g>`;
    fill += g(fonts.draw(font, ch, 0, 0, size, ln.color, { anchor: 'middle' }));
    outline += g(stroked(fonts.draw(font, ch, 0, 0, size, ln.outline, { anchor: 'middle' }), ln.outline, sw));
  });
  return { outline, fill };
}

export interface ComposeInput {
  details: PatchDetails;
  fonts: FontSet;
  /** Raster source (already prepared, data: URL). */
  image?: { href: string; w: number; h: number };
  /** Vector source: the art is kept as vector, text is laid on top. */
  svgText?: string;
}

export function composePatch(input: ComposeInput): { svg: string; width: number; height: number } {
  const d = input.details;
  let w = W, h = f(W * ASPECT[d.aspect]);

  let art = '';
  if (input.svgText) {
    // Use the art's own proportions; nest it as an inner <svg> like patchSvg.ts does.
    const vb = /viewBox="([\d.\s,-]+)"/.exec(input.svgText)?.[1].trim().split(/[\s,]+/).map(Number);
    const aspect = vb && vb[2] > 0 ? vb[3] / vb[2] : 1;
    h = f(W * aspect);
    art = input.svgText
      .replace(/^<\?xml[^>]*>\s*/, '')
      .replace(/<svg\b([^>]*)>/, (_m, attrs: string) => `<svg${attrs.replace(/\s(width|height|x|y)="[^"]*"/g, '')} x="0" y="0" width="${w}" height="${h}">`);
  } else {
    const path = shapePath(d.shape, w, h);
    const parts = [`<path d="${path}" fill="${d.background}"/>`];
    if (input.image) {
      const im = input.image;
      const s = (d.fit === 'cover' ? Math.max : Math.min)(w / im.w, h / im.h);
      const dw = im.w * s, dh = im.h * s;
      const x = (w - dw) * d.fx, y = (h - dh) * d.fy;
      parts.push(`<g clip-path="url(#shape)"><image href="${im.href}" x="${f(x)}" y="${f(y)}" width="${f(dw)}" height="${f(dh)}" preserveAspectRatio="none"/></g>`);
    }
    art = `<defs><clipPath id="shape"><path d="${path}"/></clipPath></defs>${parts.join('')}`;
  }

  let outlines = '', fills = '';
  for (const ln of d.lines) {
    const r = lineSvg(input.fonts, ln, w, h);
    outlines += r.outline; fills += r.fill;
  }
  const text = (outlines ? `<g>${outlines}</g>` : '') + (fills ? `<g data-live-text="1">${fills}</g>` : '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${art}${text}</svg>`;
  return { svg, width: w, height: h };
}
