// Test shim for '@/lib/studio/fonts': canvas-measured fonts instead of opentype outlines.
import type { FontKey, FontSet } from '../../src/lib/studio/fonts';
export type { FontKey, FontSet };
const cv = document.createElement('canvas').getContext('2d')!;
const fam = (k: string): [string, number] => { const [f, w] = k.split('-'); return [f === 'playfair' ? 'Lora' : 'Inter', Number(w)]; };
const set: FontSet = {
  width(k, text, size) { const [f, w] = fam(k); cv.font = `${w} ${size}px "${f}"`; return cv.measureText(text).width; },
  draw(k, text, x, y, size, fill, o = {}) {
    const [f, w] = fam(k);
    return `<g transform="translate(${x} ${y})"><text${o.skew ? ` transform="skewX(${-o.skew})"` : ''} font-family="${f}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${o.anchor ?? 'start'}">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></g>`;
  },
  missing: () => [],
};
export const loadFonts = () => Promise.resolve(set);
export const createOutlineFonts = () => set;
