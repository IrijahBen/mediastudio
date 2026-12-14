import type { Template } from '../types';
import { arrowUpRight, photo, rect } from '../scene';
import { draw, layout } from '../typeset';

/** Black-and-white photo, two-tone "Breaking" badge, headline with highlighted words. */
export const breaking: Template = {
  id: 'breaking',
  name: 'Breaking news',
  category: 'News',
  description: 'Greyscale photo over a dark panel with a red/blue badge and highlighted headline.',
  themes: ['signal', 'ember', 'navy'],
  fields: [
    { key: 'badgeA', label: 'Badge (red half)', type: 'text', default: 'Breaking', max: 14 },
    { key: 'badgeB', label: 'Badge (blue half)', type: 'text', default: 'News', max: 14 },
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'High-Level Meeting Highlights on Regional Developments and *Ongoing Diplomatic Coordination*', max: 150, help: 'Words between *stars* turn red.' },
    { key: 'summary', label: 'Summary', type: 'textarea', default: 'Officials reviewed current developments and reinforced ongoing diplomatic engagement.', max: 160 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'mono', label: 'Make photo black & white', type: 'toggle', default: true },
    { key: 'cta', label: 'Link label', type: 'text', default: 'Read More', max: 20 },
    { key: 'url', label: 'Website', type: 'text', default: 'www.yoursite.com', max: 40 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape, brand } = c;
    s.add(rect(0, 0, w, h, t.bg));
    const wide = shape === 'wide';
    const tone = v.mono === false ? ({ kind: 'color' } as const) : ({ kind: 'gray', contrast: 1.08 } as const);

    // Regions
    const imgW = wide ? w * 0.5 : w;
    const imgH = wide ? h : h * (shape === 'tall' ? 0.58 : 0.64);
    photo(c, 'image', 0, 0, imgW, imgH, { tone });
    s.add(rect(0, 0, imgW, imgH, 'rgba(0,0,0,.18)'));
    const px = wide ? imgW : 0, py = wide ? 0 : imgH;
    const pw = w - px, ph = h - py;
    s.add(rect(px, py, pw, ph, t.bg));

    // Badge: two skewed halves
    const bh = (wide ? 70 : 78) * k, bs = bh * 0.62;
    const a = (v.badgeA || '').toUpperCase().trim(), b = (v.badgeB || '').toUpperCase().trim();
    const aw = fonts.width('redhat-900', a, bs) + bh * 0.9, bw = fonts.width('redhat-900', b, bs) + bh * 0.9;
    const bw0 = aw + bw;
    const bx = wide ? px + 70 * k : (w - bw0) / 2;
    const by = wide ? 70 * k : py - bh / 2;
    const sk = 0.2;
    const quad = (x: number, wd: number, fill: string) => `<path d="M${x + sk * bh} ${by}H${x + wd + sk * bh}L${x + wd} ${by + bh}H${x}Z" fill="${fill}"/>`;
    s.add(quad(bx, aw, t.accent), quad(bx + aw, bw, t.accent2));
    s.add(fonts.draw('redhat-900', a, bx + aw / 2 + sk * bh * 0.5, by + bh / 2 + bs * 0.36, bs, '#fff', { anchor: 'middle', skew: 11 }));
    s.add(fonts.draw('redhat-900', b, bx + aw + bw / 2 + sk * bh * 0.5, by + bh / 2 + bs * 0.36, bs, '#fff', { anchor: 'middle', skew: 11 }));

    // Copy block
    const left = wide ? px + 90 * k : w * 0.135;
    const right = w - (wide ? 70 : 108) * k;
    const colW = right - left;
    const textTop = wide ? by + bh + 50 * k : py + bh / 2 + 54 * k;
    const bottom = h - (wide ? 60 : 86) * k;
    const ctaH = 60 * k;
    const sumSize = 28 * k;
    const sum = layout(fonts, 'poppins-400', v.summary, { width: wide ? colW : colW * 0.62, size: sumSize, minSize: 18 * k, maxLines: 3, lh: 1.35 });
    const reserve = Math.max(sum.height, ctaH) + 26 * k;
    const head = layout(fonts, 'redhat-700', v.headline, { width: colW, size: (wide ? 66 : 70) * k, minSize: 30 * k, maxLines: 6, maxHeight: bottom - textTop - reserve, lh: 1.1 });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    s.add(rect(left - 32 * k, textTop + 4 * k, 5 * k, head.height - 8 * k, '#fff'));
    s.add(draw(fonts, head, left, textTop, { fill: '#fff', accent: t.accent }));
    const sy = Math.min(textTop + head.height + 24 * k, bottom - reserve + 26 * k);
    s.add(draw(fonts, sum, left, sy, { fill: 'rgba(255,255,255,.88)' }));

    // Read more
    const cta = (v.cta || '').trim();
    const url = (v.url || brand.url || '').trim();
    const ry = wide ? bottom - 30 * k : sy + 12 * k;
    if (cta) {
      const cs = 34 * k;
      const cw = fonts.width('playfair-600', cta, cs);
      const cx = wide ? left : right - cw - 34 * k;
      s.add(fonts.draw('playfair-600', cta, cx, ry + 22 * k, cs, '#fff'));
      s.add(`<circle cx="${cx + cw + 22 * k}" cy="${ry + 11 * k}" r="${13 * k}" fill="${t.accent}"/>`);
      s.add(arrowUpRight(cx + cw + 22 * k - 8 * k, ry + 11 * k - 8 * k, 16 * k, '#fff', 2.6 * k));
      if (url) s.add(fonts.draw('poppins-400', url.toUpperCase(), wide ? left : right, ry + 22 * k + 40 * k, 17 * k, 'rgba(255,255,255,.65)', { anchor: wide ? 'start' : 'end' }));
    } else if (url) {
      s.add(fonts.draw('poppins-400', url.toUpperCase(), right, ry + 22 * k, 17 * k, 'rgba(255,255,255,.65)', { anchor: 'end' }));
    }
  },
};
