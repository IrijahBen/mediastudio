// Text layout: wrap, auto-fit and draw. Copy is user-supplied, so every text block can shrink to fit
// (down to a floor) instead of overflowing, and tells the caller when it had to cut words.
//
// Markup: *word or phrase* marks accent text. A newline starts a new line.

import type { FontKey, FontSet } from './fonts';

export interface Word { t: string; accent: boolean; w: number }
export interface Line { words: Word[]; w: number }
export interface Block {
  font: FontKey; size: number; lh: number; lines: Line[]; height: number; width: number;
  /** Words had to be dropped (ellipsis) because even the smallest size did not fit. */
  cut: boolean;
}

export interface LayoutOpts {
  width: number;
  size: number;
  minSize?: number;
  maxLines?: number;
  maxHeight?: number;
  lh?: number;
  upper?: boolean;
}

function tokenize(text: string, upper?: boolean): Word[][] {
  const src = upper ? text.toUpperCase() : text;
  return src.split('\n').map((para) => {
    const words: Word[] = [];
    let accent = false, cur = '', curAccent = false;
    const flush = () => { if (cur) words.push({ t: cur, accent: curAccent, w: 0 }); cur = ''; curAccent = false; };
    for (const ch of para) {
      if (ch === '*') { accent = !accent; continue; }
      if (/\s/.test(ch)) { flush(); continue; }
      if (!cur) curAccent = accent;
      if (accent) curAccent = true;
      cur += ch;
    }
    flush();
    return words;
  });
}

function wrapAt(fonts: FontSet, font: FontKey, paras: Word[][], size: number, width: number): Line[] {
  const space = fonts.width(font, ' ', size);
  const lines: Line[] = [];
  for (const words of paras) {
    let line: Line = { words: [], w: 0 };
    if (!words.length) { lines.push(line); continue; }
    for (const word of words) {
      const w = fonts.width(font, word.t, size);
      const next = line.words.length ? line.w + space + w : w;
      if (next <= width || !line.words.length) {
        line.words.push({ ...word, w });
        line.w = next;
      } else {
        lines.push(line);
        line = { words: [{ ...word, w }], w };
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Longest single word at this size: a size where a word is wider than the box would break mid-word, so avoid it. */
function widest(fonts: FontSet, font: FontKey, paras: Word[][], size: number): number {
  let m = 0;
  for (const p of paras) for (const w of p) m = Math.max(m, fonts.width(font, w.t, size));
  return m;
}

export function layout(fonts: FontSet, font: FontKey, text: string, o: LayoutOpts): Block {
  const lh = o.lh ?? 1.2;
  const paras = tokenize((text ?? '').trim(), o.upper);
  const minSize = o.minSize ?? Math.max(10, Math.round(o.size * 0.5));
  const maxLines = o.maxLines ?? Infinity;
  const fits = (lines: Line[], size: number) =>
    lines.length <= maxLines && (o.maxHeight == null || lines.length * lh * size <= o.maxHeight);

  let size = o.size;
  let lines = wrapAt(fonts, font, paras, size, o.width);
  while (size > minSize && (!fits(lines, size) || widest(fonts, font, paras, size) > o.width)) {
    size = Math.max(minSize, size - 1);
    lines = wrapAt(fonts, font, paras, size, o.width);
  }

  let cut = false;
  if (!fits(lines, size)) {
    // Floor reached. Keep what fits and end the last line with an ellipsis.
    const keep = Math.max(1, Math.min(maxLines, o.maxHeight != null ? Math.floor(o.maxHeight / (lh * size)) : maxLines));
    lines = lines.slice(0, keep);
    const last = lines[lines.length - 1];
    while (last.words.length > 1 && fonts.width(font, last.words.map((w) => w.t).join(' ') + '…', size) > o.width) last.words.pop();
    const tail = last.words[last.words.length - 1];
    tail.t = tail.t.replace(/[.,;:!?]+$/, '') + '…';
    tail.w = fonts.width(font, tail.t, size);
    cut = true;
  }
  const width = lines.reduce((m, l) => Math.max(m, l.w), 0);
  return { font, size, lh, lines, height: lines.length * lh * size, width, cut };
}

export interface DrawOpts {
  align?: 'left' | 'center' | 'right';
  fill: string;
  /** Colour of *accent* words. Defaults to fill. */
  accent?: string;
  /** 'color' recolours accent words; 'box' puts them on a filled highlight. */
  accentMode?: 'color' | 'box';
  boxFill?: string;
  boxInk?: string;
  skew?: number;
}

/** Draws a laid-out block with its top-left (or top-centre/right, per align) at x,y. */
export function draw(fonts: FontSet, b: Block, x: number, y: number, o: DrawOpts): string {
  const align = o.align ?? 'left';
  const space = fonts.width(b.font, ' ', b.size);
  let out = '';
  b.lines.forEach((line, i) => {
    const top = y + i * b.lh * b.size;
    const base = top + (b.lh * b.size) / 2 + b.size * 0.36;
    let cx = align === 'left' ? x : align === 'center' ? x - line.w / 2 : x - line.w;
    let boxStart: number | null = null;
    const closeBox = (endX: number) => {
      if (boxStart == null) return;
      const pad = b.size * 0.18, h = b.size * 1.04;
      out += `<rect x="${(boxStart - pad).toFixed(1)}" y="${(base - b.size * 0.78).toFixed(1)}" width="${(endX - boxStart + pad * 2).toFixed(1)}" height="${h.toFixed(1)}" rx="${(b.size * 0.1).toFixed(1)}" fill="${o.boxFill ?? o.accent ?? o.fill}"/>`;
      boxStart = null;
    };
    // Boxes first so text sits on top of them.
    if (o.accentMode === 'box') {
      let px = cx;
      line.words.forEach((w, wi) => {
        if (w.accent && boxStart == null) boxStart = px;
        if (!w.accent) closeBox(px - space);
        px += w.w + space;
        if (wi === line.words.length - 1) closeBox(px - space);
      });
    }
    line.words.forEach((w) => {
      const fill = w.accent ? (o.accentMode === 'box' ? o.boxInk ?? o.fill : o.accent ?? o.fill) : o.fill;
      out += fonts.draw(b.font, w.t, cx, base, b.size, fill, { skew: o.skew });
      cx += w.w + space;
    });
  });
  return out;
}

/** Convenience: lay out and draw in one go. Returns markup, the block, and whether text was cut. */
export function text(fonts: FontSet, font: FontKey, str: string, x: number, y: number, lo: LayoutOpts, d: DrawOpts) {
  const block = layout(fonts, font, str, lo);
  return { svg: draw(fonts, block, x, y, d), block };
}
