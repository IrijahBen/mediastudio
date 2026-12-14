import type { Template } from '../types';
import { brandMark, linear, photo, pill, radial, rect } from '../scene';
import { mix } from '../themes';
import { draw, layout } from '../typeset';
import { poly, r2 } from './shared';

/* ---------------------------------------------------------------------------------------------
 * Greeting poster: festival / national-day / congratulations. Photo fading into white, big coloured title.
 * ------------------------------------------------------------------------------------------- */
export const greeting: Template = {
  id: 'greeting',
  name: 'Greeting poster',
  category: 'Events',
  description: 'Festival, national day or congratulations poster: photo fading to white with a big coloured title.',
  themes: ['verdant', 'crimson', 'royal', 'ember'],
  fields: [
    { key: 'lead', label: 'Small line above', type: 'text', default: 'Happy', max: 30 },
    { key: 'title', label: 'Title', type: 'textarea', default: 'Independence Day', max: 50 },
    { key: 'subtitle', label: 'Message', type: 'textarea', default: 'Warm wishes to you and your family on this special day.', max: 120 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'contact1', label: 'Footer left', type: 'text', default: '', max: 34, help: 'Blank uses the brand website.' },
    { key: 'contact2', label: 'Footer right', type: 'text', default: '', max: 34, help: 'Blank uses the brand handle.' },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape, brand } = c;
    const wide = shape === 'wide';
    const m = 64 * k;
    const white = '#ffffff';
    s.add(rect(0, 0, w, h, white));
    const barH = 88 * k;
    const ph = wide ? h - barH : h * (shape === 'tall' ? 0.6 : 0.64);
    const px = wide ? w * 0.46 : 0, pw = w - px;
    photo(c, 'image', px, 0, pw, ph);
    s.add(rect(px, 0, pw, ph, 'rgba(0,0,0,.08)'));
    if (wide) s.add(rect(px - 1, 0, pw * 0.38, ph, linear(c, px, 0, px + pw * 0.38, 0, [[0, white, 1], [1, white, 0]])));
    else s.add(rect(0, ph * 0.5, w, ph * 0.5 + 1, linear(c, 0, ph * 0.5, 0, ph, [[0, white, 0], [0.7, white, 0.85], [1, white, 1]])));
    brandMark(c, wide ? m : w - m, m * 0.6, 46 * k, { ink: wide ? t.bg : '#fff', tile: t.accent, align: wide ? 'start' : 'end' });

    const left = m, colW = wide ? w * 0.44 - m : w - m * 2;
    const align = wide ? 'left' : 'center';
    const cx = wide ? left : w / 2;
    const bottom = h - barH - 34 * k;
    const sub = layout(fonts, 'poppins-500', v.subtitle, { width: wide ? colW : colW * 0.82, size: 29 * k, minSize: 15 * k, maxLines: 3, lh: 1.35 });
    const lead = (v.lead || '').trim();
    const leadH = lead ? 56 * k : 0;
    const top = wide ? m * 2.2 : ph * 0.82;
    const maxHead = bottom - top - leadH - sub.height - 24 * k;
    const head = layout(fonts, 'montserrat-900', v.title, { width: colW, size: (wide ? 104 : 124) * k, minSize: 38 * k, maxLines: 3, maxHeight: wide ? undefined : Math.max(110 * k, maxHead), lh: 1.0, upper: true });
    if (head.cut) s.warn('Title is too long and was shortened.');
    const total = leadH + head.height + 22 * k + sub.height;
    const y0 = wide ? Math.max(m * 1.6, (h - barH - total) / 2) : Math.min(top, bottom - total);
    if (lead) s.add(fonts.draw('poppins-700', lead.toUpperCase(), cx, y0 + 34 * k, 34 * k, t.accent, { anchor: wide ? 'start' : 'middle' }));
    s.add(draw(fonts, head, cx, y0 + leadH, { align, fill: t.bg }));
    s.add(draw(fonts, sub, cx, y0 + leadH + head.height + 22 * k, { align, fill: '#3a3f4b' }));

    s.add(rect(0, h - barH, w, barH, t.bg));
    s.add(rect(0, h - barH, w, 6 * k, t.accent));
    const a = (v.contact1 || brand.url || '').trim(), b = (v.contact2 || brand.handle || '').trim();
    if (a) s.add(fonts.draw('poppins-600', a, m, h - barH / 2 + 8 * k, 24 * k, '#fff'));
    if (b) s.add(fonts.draw('poppins-600', b, w - m, h - barH / 2 + 8 * k, 24 * k, '#fff', { anchor: 'end' }));
  },
};

/* ---------------------------------------------------------------------------------------------
 * Event announcement (gaming / league / launch): glow behind a cut-out person, big slanted title.
 * ------------------------------------------------------------------------------------------- */
export const esports: Template = {
  id: 'esports',
  name: 'Event announcement',
  category: 'Events',
  description: 'Gaming, league or launch announcement: glowing backdrop, cut-out photo and a big slanted title.',
  themes: ['arena', 'crimson', 'cobalt', 'emerald'],
  fields: [
    { key: 'layout', label: 'Layout', type: 'select', default: 'side', options: [{ value: 'side', label: 'Person on the right' }, { value: 'center', label: 'Person in the middle, title in front' }] },
    { key: 'kicker', label: 'Small line above', type: 'text', default: 'Registration is', max: 30 },
    { key: 'title', label: 'Title', type: 'textarea', default: 'Opening\nSoon!', max: 40, help: 'A new line starts a new row.' },
    { key: 'subtitle', label: 'Event name', type: 'text', default: 'Summer League · Season 1', max: 44 },
    { key: 'presenter', label: 'Presented by', type: 'text', default: '', max: 40 },
    { key: 'image', label: 'Photo (a cut-out PNG works best)', type: 'image' },
    { key: 'handle', label: 'Footer handle', type: 'text', default: '', max: 30, help: 'Blank uses the brand handle.' },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape, brand } = c;
    const wide = shape === 'wide';
    const m = 62 * k;
    const center = v.layout === 'center' && !wide;
    s.add(rect(0, 0, w, h, linear(c, 0, 0, w, h, [[0, mix(t.bg, '#000000', 0.2)], [1, t.bg2]])));
    // diagonal light bars
    s.add(poly([[w * 0.55, 0], [w * 0.78, 0], [w * 0.38, h], [w * 0.15, h]], t.accent, 0.16));
    s.add(poly([[w * 0.8, 0], [w * 0.9, 0], [w * 0.5, h], [w * 0.4, h]], t.accent2, 0.1));
    // glow
    const gx = center ? w / 2 : wide ? w * 0.74 : w * 0.7, gy = h * (center ? 0.4 : 0.48);
    s.add(`<circle cx="${r2(gx)}" cy="${r2(gy)}" r="${r2(Math.min(w, h) * 0.5)}" fill="${radial(c, gx, gy, Math.min(w, h) * 0.5, [[0, t.accent, 0.55], [1, t.accent, 0]])}"/>`);

    const px = center ? w * 0.12 : wide ? w * 0.5 : w * 0.34, pw = center ? w * 0.76 : w - px;
    const py = center ? h * 0.1 : h * 0.12, ph = center ? h * 0.66 : h * 0.88;
    photo(c, 'image', px, py, pw, ph);
    // fade the photo's edges into the backdrop
    const edge = mix(t.bg, '#000000', 0.2);
    s.add(rect(px - 1, py + ph * 0.7, pw + 2, ph * 0.3 + 1, linear(c, 0, py + ph * 0.7, 0, py + ph, [[0, edge, 0], [1, mix(t.bg2, '#000000', 0.1), 1]])));
    if (!center) s.add(rect(px - 1, py, pw * 0.3, ph, linear(c, px, 0, px + pw * 0.3, 0, [[0, edge, 1], [1, edge, 0]])));

    brandMark(c, m, m * 0.6, 44 * k, { tile: t.accent2, tileInk: '#111' });

    const left = m, colW = center ? w - m * 2 : wide ? w * 0.5 - m : w * 0.62 - m;
    const kick = (v.kicker || '').trim();
    const subT = (v.subtitle || '').trim();
    const pres = (v.presenter || '').trim();
    const handle = (v.handle || brand.handle || '').trim();
    const fy = h - m * 0.85;
    const block = (maxH: number) => layout(fonts, 'montserrat-900', v.title, { width: colW, size: (center ? 170 : wide ? 96 : 138) * k, minSize: 40 * k, maxLines: 3, maxHeight: maxH, lh: 0.98, upper: false });
    const sub = subT ? layout(fonts, 'poppins-700', subT, { width: colW, size: 34 * k, minSize: 16 * k, maxLines: 2, lh: 1.2 }) : null;
    const bottomZone = fy - 60 * k - (pres ? 40 * k : 0);
    const kickH = kick ? 52 * k : 0;
    const head = block(center ? h * 0.27 : bottomZone - (wide ? m * 1.8 : h * 0.3) - kickH - (sub ? sub.height + 26 * k : 0));
    if (head.cut) s.warn('Title is too long and was shortened.');
    const total = kickH + head.height + (sub ? sub.height + 26 * k : 0);
    const y0 = center ? h - m * 1.4 - 60 * k - total - (pres ? 40 * k : 0) : Math.max(m * 2.2, Math.min(bottomZone - total, h * 0.34));
    if (kick) pill(c, left, y0, kick, { size: 24 * k, h: 44 * k, fill: 'rgba(255,255,255,.14)', stroke: 'rgba(255,255,255,.6)', sw: 2 * k, ink: '#fff', font: 'poppins-600' });
    const hy = y0 + kickH;
    s.add(draw(fonts, head, left + 7 * k, hy + 7 * k, { fill: t.accent, skew: 8 }));
    s.add(draw(fonts, head, left, hy, { fill: '#fff', skew: 8 }));
    if (sub) s.add(draw(fonts, sub, left, hy + head.height + 26 * k, { fill: t.accent2 }));
    if (pres) s.add(fonts.draw('poppins-500', pres, left, fy - 4 * k, 24 * k, 'rgba(255,255,255,.85)'));
    if (handle) s.add(fonts.draw('poppins-600', handle, w - m, fy - 4 * k, 24 * k, '#fff', { anchor: 'end' }));
  },
};

/* ---------------------------------------------------------------------------------------------
 * Personality poster: thank-you / announcement poster for a leader, candidate or guest of honour.
 * ------------------------------------------------------------------------------------------- */
export const leader: Template = {
  id: 'leader',
  name: 'Personality poster',
  category: 'Social',
  description: 'Thank-you, congratulations or announcement poster around one person: stat badge, name plate, mountain backdrop.',
  themes: ['royal', 'verdant', 'crimson', 'plum'],
  fields: [
    { key: 'layout', label: 'Layout', type: 'select', default: 'rally', options: [{ value: 'rally', label: 'Headline + stat badge' }, { value: 'portrait', label: 'Portrait on mountains' }] },
    { key: 'tag', label: 'Top chip', type: 'text', default: 'Thank You', max: 24 },
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'Victory of *the People*', max: 70, help: 'Words between *stars* take the accent colour.' },
    { key: 'stat', label: 'Big number', type: 'text', default: '18,346', max: 12, help: 'Leave blank to hide the badge.' },
    { key: 'statLabel', label: 'Number label', type: 'text', default: 'votes', max: 20 },
    { key: 'name', label: 'Name', type: 'text', default: 'Full Name', max: 40 },
    { key: 'role', label: 'Role / party', type: 'text', default: 'Party · Constituency', max: 50 },
    { key: 'image', label: 'Photo (a cut-out PNG works best)', type: 'image' },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const wide = shape === 'wide';
    const m = 62 * k;
    const portrait = v.layout === 'portrait';
    s.add(rect(0, 0, w, h, linear(c, 0, 0, 0, h, [[0, mix(t.bg2, '#ffffff', portrait ? 0.35 : 0.05)], [1, t.bg]])));

    // mountains
    const base = h * (portrait ? 0.7 : 0.9);
    const peak = (x: number, y: number, hw: number, col: string, a: number) => s.add(poly([[x - hw, base], [x, y], [x + hw, base]], col, a));
    peak(w * 0.2, base - h * 0.34, w * 0.42, '#ffffff', portrait ? 0.45 : 0.1);
    peak(w * 0.62, base - h * 0.44, w * 0.5, '#ffffff', portrait ? 0.55 : 0.12);
    peak(w * 0.92, base - h * 0.28, w * 0.34, '#ffffff', portrait ? 0.35 : 0.08);
    s.add(rect(0, base - 1, w, h - base + 1, mix(t.bg, '#000000', 0.25)));

    // person
    const px = portrait ? (wide ? w * 0.04 : w * 0.14) : wide ? w * 0.5 : w * 0.3;
    const pw = portrait ? (wide ? w * 0.42 : w * 0.72) : w - px;
    const py = portrait ? h * (wide ? 0.08 : 0.26) : h * (wide ? 0.06 : 0.2);
    const ph = h - py - (portrait ? 0 : 0);
    photo(c, 'image', px, py, pw, ph);
    const bgAtBottom = mix(t.bg2, t.bg, 0.8);
    s.add(rect(px - 1, py, pw + 2, ph * 0.22, linear(c, 0, py, 0, py + ph * 0.22, [[0, mix(t.bg2, '#ffffff', portrait ? 0.35 : 0.05), 0.9], [1, t.bg2, 0]])));
    if (!portrait) s.add(rect(px - 1, py, pw * 0.34, ph, linear(c, px, 0, px + pw * 0.34, 0, [[0, mix(t.bg2, t.bg, 0.4), 1], [1, t.bg2, 0]])));
    void bgAtBottom;
    brandMark(c, w - m, m * 0.6, 42 * k, { align: 'end', tile: t.accent });

    const tag = (v.tag || '').trim();
    if (tag) pill(c, m, m * 0.6, tag.toUpperCase(), { size: 22 * k, h: 48 * k, fill: t.accent2, ink: '#111', font: 'poppins-700', padX: 24 * k });

    const name = (v.name || '').trim(), role = (v.role || '').trim();
    const plateH = (role ? 118 : 88) * k;

    if (portrait) {
      const colW = wide ? w * 0.5 - m : w - m * 2;
      const cx = wide ? w * 0.5 + m * 0.5 + colW / 2 : w / 2;
      const bottom = h - m - (name ? plateH + 20 * k : 0);
      const head = layout(fonts, 'montserrat-900', v.headline, { width: colW, size: (wide ? 80 : 104) * k, minSize: 34 * k, maxLines: 3, maxHeight: wide ? h * 0.5 : h * 0.24, lh: 1.02, upper: true });
      if (head.cut) s.warn('Headline is too long and was shortened.');
      const hy = wide ? (h - head.height) / 2 - (name ? 30 * k : 0) : bottom - head.height - (wide ? 0 : 0);
      s.add(rect(0, h * 0.7, w, h * 0.3, linear(c, 0, h * 0.62, 0, h, [[0, t.bg, 0], [0.5, t.bg, 0.85], [1, t.bg, 1]])));
      s.add(draw(fonts, head, cx, hy, { align: 'center', fill: '#fff', accent: t.accent2 }));
      if (name) {
        const ny = hy + head.height + 22 * k;
        s.add(fonts.draw('poppins-700', name, cx, ny + 30 * k, 36 * k, '#fff', { anchor: 'middle' }));
        if (role) s.add(fonts.draw('poppins-400', role, cx, ny + 66 * k, 22 * k, 'rgba(255,255,255,.8)', { anchor: 'middle' }));
      }
      return;
    }

    // rally layout
    const colW = wide ? w * 0.48 - m : w * 0.56;
    const head = layout(fonts, 'barlow-800', v.headline, { width: colW, size: (wide ? 120 : 160) * k, minSize: 44 * k, maxLines: 4, maxHeight: wide ? h * 0.45 : h * 0.28, lh: 0.95, upper: true });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    const hy = m * 0.6 + 48 * k + 40 * k;
    s.add(draw(fonts, head, m, hy, { fill: '#fff', accent: t.accent2 }));

    const stat = (v.stat || '').trim();
    if (stat) {
      const r = (wide ? 100 : 128) * k;
      const sx = m + r, sy = Math.min(hy + head.height + 40 * k + r, h - plateH - m - r - 20 * k);
      s.add(`<circle cx="${r2(sx)}" cy="${r2(sy)}" r="${r2(r)}" fill="${t.accent}"/><circle cx="${r2(sx)}" cy="${r2(sy)}" r="${r2(r - 8 * k)}" fill="none" stroke="${t.onAccent}" stroke-opacity=".5" stroke-width="${r2(2 * k)}"/>`);
      const num = layout(fonts, 'montserrat-900', stat, { width: r * 1.6, size: r * 0.5, minSize: r * 0.22, maxLines: 1 });
      s.add(draw(fonts, num, sx, sy - num.height * 0.62, { align: 'center', fill: t.onAccent }));
      const lab = (v.statLabel || '').trim();
      if (lab) s.add(fonts.draw('poppins-600', lab.toUpperCase(), sx, sy + r * 0.5, r * 0.17, t.onAccent, { anchor: 'middle' }));
    }

    if (name) {
      const py2 = h - m - plateH;
      const pwid = wide ? w * 0.5 - m : w - m * 2;
      s.add(rect(m, py2, pwid, plateH, t.accent, { rx: 10 * k }));
      const nm = layout(fonts, 'poppins-700', name, { width: pwid - 64 * k, size: 44 * k, minSize: 20 * k, maxLines: 1 });
      s.add(draw(fonts, nm, m + 32 * k, py2 + (role ? 14 : (plateH - nm.height) / 2 / k * k) * (role ? k : 1), { fill: t.onAccent }));
      if (role) s.add(fonts.draw('poppins-500', role, m + 32 * k, py2 + plateH - 26 * k, 22 * k, t.onAccent));
    }
  },
};
