import type { Template } from '../types';
import { brandMark, linear, photo, pill, radial, rect } from '../scene';
import { draw, layout } from '../typeset';

/** Dark editorial post: brand + tag on top, big headline, photo fading in from the bottom. */
export const insight: Template = {
  id: 'insight',
  name: 'Insight',
  category: 'News',
  description: 'Dark market/analysis post with a glowing corner and a faded photo.',
  themes: ['ember', 'cobalt', 'emerald', 'plum'],
  fields: [
    { key: 'tag', label: 'Tag (top right)', type: 'text', default: 'Insight', max: 24 },
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'The Fed’s December move could shift markets fast', max: 110, help: 'Wrap words in *stars* to highlight them.' },
    { key: 'sub', label: 'Supporting line', type: 'textarea', default: 'If a rate cut happens, here’s what it might mean for USD, equities, and upcoming inflation data', max: 170 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'footer', label: 'Footer text', type: 'text', default: 'Join the Global Trading Community', max: 60 },
    { key: 'cta1', label: 'Button 1', type: 'text', default: 'App Store', max: 18 },
    { key: 'cta2', label: 'Button 2', type: 'text', default: 'Google Play', max: 18 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const m = 72 * k;
    s.add(rect(0, 0, w, h, t.bg));

    const wide = shape === 'wide';
    const imgX = wide ? w * 0.46 : 0;
    const imgY = wide ? 0 : h * (shape === 'tall' ? 0.5 : 0.43);
    const imgW = wide ? w - imgX : w;
    const imgH = h - imgY;
    photo(c, 'image', imgX, imgY, imgW, imgH);
    // Fade the photo into the background from its leading edge.
    const fade = wide
      ? linear(c, imgX, 0, imgX + imgW * 0.55, 0, [[0, t.bg, 1], [1, t.bg, 0]])
      : linear(c, 0, imgY, 0, imgY + imgH * 0.55, [[0, t.bg, 1], [1, t.bg, 0]]);
    s.add(rect(imgX - 1, imgY - 1, imgW + 2, imgH + 2, fade));
    s.add(rect(imgX, imgY, imgW, imgH, 'rgba(0,0,0,.22)'));
    // Corner glow.
    s.add(rect(0, 0, w, h, radial(c, w * 1.02, h * 1.02, Math.max(w, h) * 0.72, [[0, t.accent, 0.9], [0.55, t.accent, 0.22], [1, t.accent, 0]])));

    s.add(rect(0, h - 200 * k, w, 200 * k, linear(c, 0, h - 200 * k, 0, h, [[0, '#000', 0], [1, '#000', 0.6]])));

    // Header
    const hh = 52 * k;
    brandMark(c, m, m * 0.85, hh);
    const tag = (v.tag || '').trim();
    if (tag) s.add(fonts.draw('inter-600', tag, w - m, m * 0.85 + hh * 0.72, 38 * k, t.ink, { anchor: 'end' }));

    // Copy
    const colW = wide ? w * 0.46 - m * 1.4 : w - m * 2;
    const top = m * 0.85 + hh + (wide ? 56 : 90) * k;
    const footerH = 90 * k;
    const free = h - top - footerH - (wide ? 20 * k : 0);
    const head = layout(fonts, 'inter-500', v.headline, { width: colW, size: (wide ? 84 : 88) * k, minSize: 36 * k, maxLines: 4, maxHeight: free * (wide ? 0.62 : 0.5), lh: 1.08 });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    s.add(draw(fonts, head, m, top, { fill: t.accent, accent: t.ink }));
    const subTop = top + head.height + 26 * k;
    const sub = layout(fonts, 'inter-400', v.sub, { width: colW, size: 44 * k, minSize: 24 * k, maxLines: 5, maxHeight: Math.max(60 * k, h - footerH - subTop - (wide ? 0 : h * 0.38)), lh: 1.18 });
    if (sub.cut) s.warn('Supporting line is too long and was shortened.');
    s.add(draw(fonts, sub, m, subTop, { fill: t.ink }));

    // Footer
    const fy = h - m * 0.85;
    const fs = 25 * k;
    s.add(fonts.draw('inter-400', v.footer || '', m, fy - 6 * k, fs, t.ink));
    let rx = w - m;
    for (const label of [v.cta2, v.cta1]) {
      if (!label?.trim()) continue;
      const bw = pill(c, rx, fy - 36 * k, label.trim(), { align: 'end', size: 23 * k, h: 50 * k, stroke: 'rgba(255,255,255,.85)', sw: 1.5 * k, ink: t.ink, font: 'inter-600', fill: 'rgba(0,0,0,.45)' });
      rx -= bw + 14 * k;
    }
  },
};
