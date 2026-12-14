import type { Template } from '../types';
import { linear, photo, pill, rect } from '../scene';
import { mix } from '../themes';
import { draw, layout } from '../typeset';
import { arrowRight, blurPhoto, brandPlate, clipRect, icon, r2 } from './shared';

/* ---------------------------------------------------------------------------------------------
 * News card: black + yellow newsroom cards in four layouts (photo on top, full-bleed, split, framed).
 * ------------------------------------------------------------------------------------------- */
export const newsmedia: Template = {
  id: 'newsmedia',
  name: 'News card',
  category: 'News',
  description: 'Black and yellow news card. Four layouts: photo on top, full-bleed photo, split with white panel, framed photo.',
  themes: ['newsroom', 'ember', 'royal'],
  fields: [
    { key: 'layout', label: 'Layout', type: 'select', default: 'stock', options: [
      { value: 'stock', label: 'Photo on top, centred headline' },
      { value: 'overlay', label: 'Full-bleed photo, big headline' },
      { value: 'split', label: 'Split with white panel' },
      { value: 'framed', label: 'Framed photo + white card' },
    ] },
    { key: 'tag', label: 'Tag', type: 'text', default: 'Breaking News', max: 24, help: 'Shown on every layout except "Photo on top".' },
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'Stock market *volatility reaches* 2030 levels', max: 110, help: 'Words between *stars* get the highlight.' },
    { key: 'summary', label: 'Summary', type: 'textarea', default: 'Investors flee to safe-haven assets amid geopolitical uncertainty', max: 150 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'cta', label: 'Button', type: 'text', default: 'Read More', max: 18 },
    { key: 'source', label: 'Source', type: 'text', default: 'Newsmedia', max: 28 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const lay = String(v.layout || 'stock');
    const wide = shape === 'wide';
    const m = 54 * k;
    const tag = (v.tag || '').trim();
    const ink = '#0e0e10';
    s.add(rect(0, 0, w, h, t.bg));

    const footer = (x0: number, x1: number, cy: number, fg: string) => {
      const cta = (v.cta || '').trim(), src = (v.source || '').trim();
      if (cta) {
        const sz = 22 * k, bh = 46 * k, tw = fonts.width('poppins-600', cta, sz);
        const bw = tw + 17 * k * 2 + 28 * k;
        s.add(rect(x0, cy - bh / 2, bw, bh, t.accent, { rx: 8 * k }));
        s.add(fonts.draw('poppins-600', cta, x0 + 17 * k, cy + sz * 0.36, sz, t.onAccent));
        s.add(arrowRight(x0 + 17 * k + tw + 9 * k, cy - 9 * k, 18 * k, t.onAccent, 2.4 * k));
      }
      if (src) s.add(fonts.draw('poppins-500', `Source : ${src}`, x1, cy + 17 * k * 0.36, 17 * k, fg, { anchor: 'end' }));
    };
    const tagPill = (x: number, y: number, size: number, align: 'start' | 'middle' = 'start') => {
      if (!tag) return 0;
      const label = tag;
      const tw = fonts.width('poppins-600', label, size), bw = tw + size * 1.5, bh = size * 2.1;
      const x0 = align === 'middle' ? x - bw / 2 : x;
      s.add(rect(x0, y, bw, bh, t.accent, { rx: size * 0.5 }));
      s.add(fonts.draw('poppins-600', label, x0 + bw / 2, y + bh / 2 + size * 0.36, size, t.onAccent, { anchor: 'middle' }));
      return bh;
    };

    if (lay === 'overlay') {
      photo(c, 'image', 0, 0, w, h);
      s.add(rect(0, 0, w, h, 'rgba(0,0,0,.12)'));
      s.add(rect(0, 0, w, h, wide
        ? linear(c, 0, 0, w * 0.72, 0, [[0, t.bg, 0.95], [0.6, t.bg, 0.6], [1, t.bg, 0]])
        : linear(c, 0, h * 0.18, 0, h, [[0, t.bg, 0], [0.5, t.bg, 0.25], [0.78, t.bg, 0.92], [1, t.bg, 1]])));
      brandPlate(c, m, m * 0.7, 56 * k, { strip: t.accent2 });
      const colW = wide ? w * 0.5 - m : w - m * 2;
      const fy = h - 62 * k;
      const sum = layout(fonts, 'poppins-400', v.summary, { width: colW * (wide ? 1 : 0.86), size: 26 * k, minSize: 16 * k, maxLines: 3, lh: 1.35 });
      const sumTop = fy - 46 * k - sum.height;
      const head = layout(fonts, 'barlow-800', v.headline, { width: colW, size: (wide ? 118 : 150) * k, minSize: 44 * k, maxLines: 4, maxHeight: Math.min(h * 0.46, sumTop - 90 * k - m * 1.4), lh: 0.98, upper: true });
      if (head.cut) s.warn('Headline is too long and was shortened.');
      const headTop = sumTop - 24 * k - head.height;
      tagPill(m, headTop - 22 * k - 48 * k, 22 * k);
      s.add(draw(fonts, head, m, headTop, { fill: '#fff', accent: t.accent }));
      s.add(draw(fonts, sum, m, sumTop, { fill: 'rgba(255,255,255,.82)' }));
      footer(m, wide ? w * 0.5 : w - m, fy, 'rgba(255,255,255,.85)');
      return;
    }

    if (lay === 'split') {
      const pw = wide ? w * 0.46 : w, ph = wide ? h : h * (shape === 'tall' ? 0.3 : 0.36);
      photo(c, 'image', 0, 0, pw, ph);
      s.add(rect(0, 0, pw, ph, 'rgba(0,0,0,.18)'));
      brandPlate(c, m * 0.8, m * 0.6, 54 * k, { strip: t.accent2 });
      const px = wide ? pw : 0, py = wide ? 0 : ph;
      const panelW = w - px;
      const barH = 96 * k;
      if (!wide) s.add(rect(0, ph - 6 * k, w, 6 * k, 'rgba(0,0,0,0)'));
      s.add(rect(px, py, panelW, h - py, '#ffffff'));
      s.add(rect(px, h - barH, panelW, barH, t.bg));
      if (tag) {
        const sz = 24 * k, bw = fonts.width('poppins-800', tag.toUpperCase(), sz) + 56 * k, bh = 54 * k;
        const by = wide ? m * 1.9 : ph - 1;
        s.add(rect(px, by, bw, bh, t.accent));
        s.add(fonts.draw('poppins-800', tag.toUpperCase(), px + 28 * k, by + bh / 2 + sz * 0.36, sz, t.onAccent));
      }
      const left = px + m + 26 * k, colW = panelW - m * 2 - 26 * k;
      const top = py + (wide ? m * 1.9 + 54 * k + 36 * k : 54 * k + 36 * k);
      const avail = h - barH - 40 * k - top;
      const sum = layout(fonts, 'poppins-400', v.summary, { width: colW, size: 26 * k, minSize: 16 * k, maxLines: 4, lh: 1.4 });
      const head = layout(fonts, 'barlow-800', v.headline, { width: colW, size: (wide ? 88 : 104) * k, minSize: 36 * k, maxLines: 5, maxHeight: avail - sum.height - 26 * k, lh: 1.0, upper: true });
      if (head.cut) s.warn('Headline is too long and was shortened.');
      s.add(rect(px + m, top + 6 * k, 6 * k, head.height - 10 * k, t.accent));
      s.add(draw(fonts, head, left, top, { fill: ink, accent: mix(t.accent, '#000000', 0.25) }));
      s.add(draw(fonts, sum, px + m, top + head.height + 26 * k, { fill: '#2a2a30' }));
      footer(px + m, w - m, h - barH / 2, '#ffffff');
      return;
    }

    if (lay === 'framed') {
      const pad = m * 0.8;
      const photoX = pad, photoW = wide ? w * 0.46 - pad : w - pad * 2;
      const topY = wide ? pad : pad * 0.8 + 26 * k;
      const photoH = wide ? h - pad * 2 : h * (shape === 'tall' ? 0.38 : 0.42);
      photo(c, 'image', photoX, topY, photoW, photoH, { rx: 34 * k });
      if (tag) tagPill(wide ? photoX + photoW / 2 : w / 2, topY - 26 * k, 24 * k, 'middle');
      const colX = wide ? photoX + photoW + pad : pad, colW = wide ? w - colX - pad : w - pad * 2;
      const fy = h - 56 * k;
      const sum = layout(fonts, 'poppins-400', v.summary, { width: colW - 20 * k, size: 24 * k, minSize: 15 * k, maxLines: 3, lh: 1.35 });
      const cardY = wide ? topY + 40 * k : topY + photoH + 22 * k;
      const padd = 30 * k;
      const headMax = fy - 54 * k - cardY - sum.height - 28 * k - padd * 2;
      const head = layout(fonts, 'poppins-600', v.headline, { width: colW - padd * 2, size: (wide ? 50 : 58) * k, minSize: 24 * k, maxLines: 4, maxHeight: headMax, lh: 1.22, upper: true });
      if (head.cut) s.warn('Headline is too long and was shortened.');
      const cardH = head.height + padd * 2;
      s.add(rect(colX, cardY, colW, cardH, '#fff', { rx: 34 * k }));
      s.add(draw(fonts, head, colX + colW / 2, cardY + padd, { align: 'center', fill: ink, accent: t.accent, accentMode: 'box', boxFill: t.accent, boxInk: t.onAccent }));
      s.add(draw(fonts, sum, colX + colW / 2, cardY + cardH + 22 * k, { align: 'center', fill: 'rgba(255,255,255,.88)' }));
      footer(colX, colX + colW, fy, 'rgba(255,255,255,.85)');
      return;
    }

    // stock: photo on top, centred headline on black, white summary box
    const pw = wide ? w * 0.46 : w;
    const ph = wide ? h : h * (shape === 'tall' ? 0.44 : 0.5);
    photo(c, 'image', 0, 0, pw, ph);
    s.add(rect(0, 0, pw, ph, 'rgba(0,0,0,.22)'));
    if (!wide) s.add(rect(0, ph - h * 0.1, w, h * 0.1, linear(c, 0, ph - h * 0.1, 0, ph, [[0, t.bg, 0], [1, t.bg, 1]])));
    brandPlate(c, m * 0.8, m * 0.6, 56 * k, { strip: t.accent2 });
    const px = wide ? pw : 0, py = wide ? 0 : ph;
    const panelW = w - px, cx = px + panelW / 2, colW = panelW - m * 2;
    const fy = h - 62 * k;
    const top = py + (wide ? m : 30 * k);
    const sum = layout(fonts, 'poppins-400', v.summary, { width: colW - 48 * k, size: 24 * k, minSize: 15 * k, maxLines: 3, lh: 1.35 });
    const boxH = sum.height + 38 * k;
    const avail = fy - 50 * k - top;
    const head = layout(fonts, 'poppins-600', v.headline, { width: colW, size: (wide ? 50 : 58) * k, minSize: 24 * k, maxLines: 5, maxHeight: avail - boxH - 26 * k, lh: 1.25, upper: true });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    const total = head.height + 26 * k + boxH;
    const y0 = top + Math.max(0, (avail - total) / 2);
    s.add(draw(fonts, head, cx, y0, { align: 'center', fill: '#fff', accent: t.accent, accentMode: 'box', boxFill: t.accent, boxInk: t.onAccent }));
    const by = y0 + head.height + 26 * k;
    s.add(rect(px + m, by, colW, boxH, '#fff', { rx: 6 * k }));
    s.add(draw(fonts, sum, cx, by + 19 * k, { align: 'center', fill: '#1a1a1a' }));
    footer(px + m, px + panelW - m, fy, 'rgba(255,255,255,.85)');
  },
};

/* ---------------------------------------------------------------------------------------------
 * Bubble caption: blurred backdrop, rounded photo, speech-bubble headline with category + date.
 * ------------------------------------------------------------------------------------------- */
export const bubble: Template = {
  id: 'bubble',
  name: 'Bubble caption',
  category: 'News',
  description: 'Rounded photo with a speech-bubble headline, category tag and date over a blurred backdrop.',
  themes: ['signal', 'cobalt', 'emerald', 'ember'],
  fields: [
    { key: 'label', label: 'Top label', type: 'text', default: 'Breaking News', max: 28 },
    { key: 'category', label: 'Category tag', type: 'text', default: 'Politics', max: 20 },
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'The company also recently announced a quarterly dividend, which will be paid on Monday', max: 150 },
    { key: 'date', label: 'Date / time', type: 'text', default: 'August 22 / 00:55', max: 30 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'cta', label: 'Footer line', type: 'text', default: 'Read More on yoursite.com', max: 44 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape, brand } = c;
    const wide = shape === 'wide';
    const m = 56 * k;
    s.add(rect(0, 0, w, h, '#16161a'));
    blurPhoto(c, 'image', 0, 0, w, h, 22 * k);
    s.add(rect(0, 0, w, h, 'rgba(8,8,12,.58)'));

    const label = (v.label || '').trim();
    if (label) s.add(fonts.draw('poppins-600', label, m, m + 18 * k, 28 * k, '#fff'));
    s.add(icon('globe', w - m - 34 * k, m - 2 * k, 38 * k, 'rgba(255,255,255,.9)', 2));

    const topY = m + 52 * k;
    const fy = h - m * 0.9;
    const cta = (v.cta || (brand.url ? `Read More on ${brand.url}` : '')).trim();
    const bubbleFill = t.accent, bubbleInk = t.onAccent;

    const photoX = m, photoY = topY;
    const photoW = wide ? w * 0.5 - m : w - m * 2;
    const photoH = wide ? h - topY - m : h * (shape === 'tall' ? 0.4 : 0.44);
    photo(c, 'image', photoX, photoY, photoW, photoH, { rx: 36 * k });

    const bx = wide ? photoX + photoW + m * 0.8 : m;
    const bw = wide ? w - bx - m : w - m * 2;
    const padd = 38 * k;
    const dateSize = 24 * k;
    const date = (v.date || '').trim();
    const bubbleTop = wide ? topY + 40 * k : photoY + photoH * 0.7;
    const avail = (wide ? fy - 50 * k : fy - 70 * k) - bubbleTop - 34 * k;
    const head = layout(fonts, 'poppins-600', v.headline, { width: bw - padd * 2, size: (wide ? 40 : 46) * k, minSize: 22 * k, maxLines: 6, maxHeight: avail - padd * 2 - (date ? dateSize * 2 : 0), lh: 1.28 });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    const bh = padd * 2 + head.height + (date ? dateSize * 1.9 : 0);
    const r = 40 * k, tail = 34 * k;
    const x = bx, y = bubbleTop;
    s.add(`<path d="M${r2(x + r)} ${r2(y)}H${r2(x + bw - r)}Q${r2(x + bw)} ${r2(y)} ${r2(x + bw)} ${r2(y + r)}V${r2(y + bh - r)}Q${r2(x + bw)} ${r2(y + bh)} ${r2(x + bw - r)} ${r2(y + bh)}H${r2(x + r * 2.2)}C${r2(x + r * 1.1)} ${r2(y + bh)} ${r2(x + r * 0.3)} ${r2(y + bh + tail * 0.3)} ${r2(x)} ${r2(y + bh + tail)}V${r2(y + r)}Q${r2(x)} ${r2(y)} ${r2(x + r)} ${r2(y)}Z" fill="${bubbleFill}"/>`);
    s.add(draw(fonts, head, x + padd, y + padd, { fill: bubbleInk }));
    if (date) s.add(fonts.draw('poppins-400', date, x + padd, y + padd + head.height + dateSize * 1.35, dateSize, bubbleInk, { opacity: 0.82 }));

    const cat = (v.category || '').trim();
    if (cat) pill(c, photoX + 26 * k, bubbleTop - 66 * k, cat.toUpperCase(), { size: 20 * k, h: 46 * k, fill: bubbleFill, ink: bubbleInk, font: 'poppins-700', padX: 24 * k });

    if (cta) {
      s.add(icon('play', bx, fy - 20 * k, 22 * k, '#fff'));
      const ctaW = layout(fonts, 'poppins-500', cta, { width: wide ? bw - 40 * k : w - m * 2 - 40 * k, size: 24 * k, minSize: 14 * k, maxLines: 1 });
      s.add(draw(fonts, ctaW, bx + 40 * k, fy - 24 * k, { fill: 'rgba(255,255,255,.92)' }));
    }
  },
};

/* ---------------------------------------------------------------------------------------------
 * Update card: blue gradient, white card with category + date, headline, photo and a contact bar.
 * ------------------------------------------------------------------------------------------- */
export const campus: Template = {
  id: 'campus',
  name: 'Update card',
  category: 'News',
  description: 'Organisation or school update: white card on a blue gradient with a photo, short report and contact bar.',
  themes: ['royal', 'navy', 'emerald', 'slate'],
  fields: [
    { key: 'kicker', label: 'Category', type: 'text', default: 'Documentation', max: 28 },
    { key: 'date', label: 'Date', type: 'text', default: 'Saturday, 14 February 2026', max: 36 },
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'Orientation Briefing for the 2026 Student Programmes', max: 100 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'body', label: 'Short report', type: 'textarea', default: 'This briefing gives students a clear understanding of the programmes on offer, how to take part, and how the work builds creativity, enterprise and stronger organisations.', max: 320 },
    { key: 'partner', label: 'Top-right line', type: 'text', default: '', max: 40 },
    { key: 'handle', label: 'Social handle', type: 'text', default: '', max: 28, help: 'Blank uses the brand handle.' },
    { key: 'site', label: 'Website', type: 'text', default: '', max: 28, help: 'Blank uses the brand website.' },
    { key: 'phone', label: 'Phone', type: 'text', default: '', max: 22 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape, brand } = c;
    const wide = shape === 'wide';
    const m = 58 * k;
    const navy = mix(t.bg2, '#000000', 0.25);
    s.add(rect(0, 0, w, h, linear(c, 0, 0, w * 0.2, h, [[0, t.bg2], [1, t.bg]])));
    // soft watermark swirls
    for (let i = 0; i < 3; i++) {
      s.add(`<ellipse cx="${r2(w * (0.2 + i * 0.35))}" cy="${r2(h * (i % 2 ? 0.08 : 0.92))}" rx="${r2(w * 0.38)}" ry="${r2(h * 0.14)}" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="${r2(26 * k)}" transform="rotate(${-18 + i * 14} ${r2(w * (0.2 + i * 0.35))} ${r2(h * (i % 2 ? 0.08 : 0.92))})"/>`);
    }

    const partner = (v.partner || '').trim();
    brandPlate(c, m, m * 0.7, 52 * k, { strip: t.accent2 === '#ffffff' ? '#ffd23f' : t.accent2 });
    if (partner) s.add(fonts.draw('poppins-600', partner, w - m, m * 0.7 + 52 * k * 0.62, 20 * k, 'rgba(255,255,255,.9)', { anchor: 'end' }));

    const cardX = m * 0.75, cardW = w - cardX * 2;
    const cardY = m * 0.7 + 52 * k + 26 * k;
    const barH = 58 * k;
    const barY = h - m * 0.75 - barH;
    const cardH = barY - 28 * k - cardY;
    s.add(rect(cardX, cardY, cardW, cardH, '#ffffff', { rx: 44 * k }));

    const ix = cardX + 40 * k, iw = cardW - 80 * k;
    const kick = (v.kicker || '').trim(), date = (v.date || '').trim();
    const rowY = cardY + 40 * k;
    if (kick) s.add(fonts.draw('inter-700', kick, ix, rowY + 20 * k, 26 * k, navy));
    if (date) s.add(fonts.draw('inter-500', date, kick ? ix + fonts.width('inter-700', kick, 26 * k) + 30 * k : ix, rowY + 20 * k, 24 * k, '#6b7080'));

    const colTop = rowY + 56 * k;
    const textW = wide ? iw * 0.5 : iw;
    const photoH = wide ? cardH - (colTop - cardY) - 46 * k : cardH * (shape === 'tall' ? 0.38 : 0.4);
    const head = layout(fonts, 'inter-700', v.headline, { width: textW, size: (wide ? 50 : 62) * k, minSize: 26 * k, maxLines: 4, maxHeight: wide ? cardH * 0.5 : cardH * 0.28, lh: 1.14 });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    s.add(draw(fonts, head, ix, colTop, { fill: navy }));

    if (wide) {
      const px = ix + textW + 36 * k, pw = iw - textW - 36 * k;
      clipRect(c, cardX, cardY, cardW, cardH, 44 * k);
      photo(c, 'image', px, colTop, pw, photoH, { rx: 26 * k });
      s.add('</g>');
      const bodyTop = colTop + head.height + 24 * k;
      const body = layout(fonts, 'inter-500', v.body, { width: textW, size: 24 * k, minSize: 14 * k, maxLines: 8, maxHeight: cardY + cardH - bodyTop - 30 * k, lh: 1.5 });
      s.add(draw(fonts, body, ix, bodyTop, { fill: '#2f3a66' }));
    } else {
      const py = colTop + head.height + 28 * k;
      photo(c, 'image', ix, py, iw, photoH, { rx: 26 * k });
      const bodyTop = py + photoH + 30 * k;
      const body = layout(fonts, 'inter-500', v.body, { width: iw, size: 27 * k, minSize: 15 * k, maxLines: 8, maxHeight: cardY + cardH - bodyTop - 10 * k, lh: 1.5 });
      s.add(draw(fonts, body, ix, bodyTop, { fill: '#2f3a66' }));
    }
    // card fades into the background at the bottom, like the text is dissolving
    const fadeH = cardH * 0.22;
    const bgAt = mix(t.bg2, t.bg, Math.min(1, (cardY + cardH) / h));
    s.add(rect(cardX, cardY + cardH - fadeH, cardW, fadeH + 1, linear(c, 0, cardY + cardH - fadeH, 0, cardY + cardH, [[0, '#ffffff', 0], [1, bgAt, 1]])));

    // contact bar
    const handle = (v.handle || brand.handle || '').trim(), site = (v.site || brand.url || '').trim(), phone = (v.phone || '').trim();
    const segs: { ic: 'insta' | 'globe' | 'phone'; text: string }[] = [];
    if (handle) segs.push({ ic: 'insta', text: handle });
    if (site) segs.push({ ic: 'globe', text: site });
    if (phone) segs.push({ ic: 'phone', text: phone });
    if (segs.length) {
      const gap = 10 * k, segW = (cardW - gap * (segs.length - 1)) / segs.length;
      segs.forEach((sg, i) => {
        const x = cardX + i * (segW + gap);
        s.add(rect(x, barY, segW, barH, 'rgba(255,255,255,.2)', { rx: 12 * k }));
        s.add(icon(sg.ic, x + 18 * k, barY + barH / 2 - 12 * k, 24 * k, '#fff', 2));
        const lab = layout(fonts, 'inter-500', sg.text, { width: segW - 70 * k, size: 21 * k, minSize: 12 * k, maxLines: 1 });
        s.add(draw(fonts, lab, x + 54 * k, barY + (barH - lab.height) / 2, { fill: '#fff' }));
      });
    }
  },
};
