import type { Template } from '../types';
import { arrowUpRight, brandMark, linear, photo, pill, rect } from '../scene';
import { mix } from '../themes';
import { dateChip, draw, duoPhoto, footerCta, layout, rows } from './common';

const m72 = (k: number) => 72 * k;

/** Duotone photo + big statement. Two layouts: text over the photo, or photo along the bottom. */
export const announce: Template = {
  id: 'announce',
  name: 'Announcement',
  category: 'Events',
  description: 'Duotone event/announcement post with date tag and a register button.',
  themes: ['sunburst', 'navy', 'emerald', 'ember'],
  fields: [
    { key: 'date', label: 'Date tag', type: 'text', default: '12th – 14th September 2025', max: 34 },
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'Some rooms change everything.\n*Be in the right one.*', max: 120, help: 'Press Enter for a new line. *Stars* highlight.' },
    { key: 'body', label: 'Body', type: 'textarea', default: 'Meet industry leaders, investors, engineers, and visionaries redefining the future of your industry.', max: 220 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'layout', label: 'Layout', type: 'select', default: 'overlay', options: [{ value: 'overlay', label: 'Text over photo' }, { value: 'bottom', label: 'Photo at the bottom' }] },
    { key: 'cta', label: 'Button', type: 'text', default: 'Register:', max: 20 },
    { key: 'url', label: 'Website', type: 'text', default: '', max: 40, help: 'Blank uses the brand website.' },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const m = m72(k);
    const wide = shape === 'wide';
    const bottom = v.layout === 'bottom' && !wide;
    s.add(rect(0, 0, w, h, t.bg));
    if (bottom) {
      const py = h * 0.56;
      duoPhoto(c, 'image', 0, py, w, h - py);
      s.add(rect(0, py - 1, w, 2 + h * 0.2, linear(c, 0, py, 0, py + h * 0.2, [[0, t.bg, 1], [1, t.bg, 0]])));
    } else {
      duoPhoto(c, 'image', 0, 0, w, h);
      const g = wide ? linear(c, 0, 0, w * 0.75, 0, [[0, t.bg, 0.96], [0.55, t.bg, 0.78], [1, t.bg, 0.1]])
                     : linear(c, 0, 0, 0, h, [[0, t.bg, 0.94], [0.5, t.bg, 0.66], [1, t.bg, 0.12]]);
      s.add(rect(0, 0, w, h, g));
    }
    brandMark(c, m, m * 0.7, 44 * k);
    dateChip(c, v.date, w - m, m * 0.7, 15 * k);

    const colW = wide ? w * 0.52 : w - m * 2;
    const top = shape === 'tall' ? h * 0.2 : wide ? h * 0.26 : h * 0.2;
    const body = layout(fonts, 'poppins-400', v.body, { width: colW, size: 31 * k, minSize: 19 * k, maxLines: 5, lh: 1.4 });
    const head = layout(fonts, 'poppins-700', v.headline, { width: colW, size: (wide ? 88 : 80) * k, minSize: 34 * k, maxLines: 5, maxHeight: h * (bottom ? 0.28 : 0.4), lh: 1.08 });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    s.add(draw(fonts, head, m, top, { fill: '#fff', accent: t.accent }));
    s.add(draw(fonts, body, m, top + head.height + 30 * k, { fill: 'rgba(255,255,255,.92)' }));
    footerCta(c, v.cta, v.url, m, h - m * 0.75, k, '#fff');
  },
};

/** Offer / discount post with a big value badge. */
export const offer: Template = {
  id: 'offer',
  name: 'Offer / discount',
  category: 'Marketing',
  description: 'Duotone photo with a headline, a big value badge and a limited-slots tag.',
  themes: ['sunburst', 'navy', 'ember', 'plum'],
  fields: [
    { key: 'date', label: 'Date tag', type: 'text', default: '12th – 14th September 2025', max: 34 },
    { key: 'chip', label: 'Label', type: 'text', default: 'Early bird discount!', max: 30 },
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'All registrants from June through July enjoy a massive 50% discount to attend!', max: 150 },
    { key: 'value', label: 'Big value', type: 'text', default: '50% OFF', max: 14 },
    { key: 'note', label: 'Small note', type: 'text', default: 'Limited slots available', max: 30 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'cta', label: 'Button', type: 'text', default: 'Register:', max: 20 },
    { key: 'url', label: 'Website', type: 'text', default: '', max: 40 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const m = m72(k);
    const wide = shape === 'wide';
    s.add(rect(0, 0, w, h, t.bg));
    duoPhoto(c, 'image', 0, 0, w, h);
    s.add(rect(0, 0, w, h, wide ? linear(c, 0, 0, w, 0, [[0, t.bg, 0.92], [0.6, t.bg, 0.6], [1, t.bg, 0.3]]) : linear(c, 0, 0, 0, h, [[0, t.bg, 0.55], [0.4, t.bg, 0.72], [1, t.bg, 0.92]])));
    brandMark(c, m, m * 0.7, 44 * k);
    dateChip(c, v.date, w - m, m * 0.7, 15 * k);

    const colW = wide ? w * 0.56 : w - m * 2;
    const top = wide ? h * 0.24 : shape === 'tall' ? h * 0.3 : h * 0.27;
    let y = top;
    const chip = (v.chip || '').trim().toUpperCase();
    if (chip) {
      const cw = pill(c, m, y, chip, { size: 28 * k, h: 62 * k, fill: t.accent, ink: t.onAccent, font: 'poppins-700', padX: 26 * k });
      y += 62 * k + 30 * k;
      void cw;
    }
    const head = layout(fonts, 'poppins-700', v.headline, { width: colW, size: (wide ? 70 : 74) * k, minSize: 30 * k, maxLines: 5, maxHeight: h * 0.3, lh: 1.1 });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    s.add(draw(fonts, head, m, y, { fill: '#fff', accent: t.accent }));
    y += head.height + 44 * k;

    // Value badge
    const vs = 76 * k;
    const val = (v.value || '').toUpperCase().trim();
    if (val) {
      const vw = fonts.width('poppins-800', val, vs) + 80 * k, vh = 150 * k;
      s.add(rect(m, y, vw, vh, t.accent, { rx: 36 * k }));
      s.add(fonts.draw('poppins-800', val, m + vw / 2, y + vh / 2 + vs * 0.36, vs, t.onAccent, { anchor: 'middle' }));
      const note = (v.note || '').trim();
      if (note) pill(c, m + vw + 28 * k, y + vh / 2 - 36 * k, note, { size: 24 * k, h: 72 * k, stroke: 'rgba(255,255,255,.7)', sw: 2 * k, ink: '#fff', font: 'poppins-500', padX: 30 * k });
    }
    footerCta(c, v.cta, v.url, m, h - m * 0.75, k, '#fff');
  },
};

/** Agenda / schedule: rows of "date | title | detail". Also works as a weekly schedule. */
export const agenda: Template = {
  id: 'agenda',
  name: 'Events list / schedule',
  category: 'Events',
  description: 'A titled list of dated items. One line each: date | title | detail.',
  themes: ['sunburst', 'navy', 'ember', 'emerald'],
  fields: [
    { key: 'title', label: 'Title', type: 'text', default: 'Upcoming Events', max: 40 },
    { key: 'items', label: 'Items (one per line)', type: 'textarea', default: '12/09 | Networking Session | Explore investment-ready projects, regional infrastructure, blueprints and strategic partnerships.\n13/09 | One-on-one | Explore investment-ready projects, regional infrastructure, blueprints and strategic partnerships.\n14/09 | Breakout Sessions | Explore investment-ready projects, regional infrastructure, blueprints and strategic partnerships.', max: 900, help: 'Format: date | title | detail. Detail is optional. Up to 7 items.' },
    { key: 'image', label: 'Background photo (optional)', type: 'image' },
    { key: 'cta', label: 'Button', type: 'text', default: 'Register:', max: 20 },
    { key: 'url', label: 'Website', type: 'text', default: '', max: 40 },
    { key: 'dateTag', label: 'Date tag', type: 'text', default: '12th – 14th September 2025', max: 34 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const m = m72(k);
    const wide = shape === 'wide';
    s.add(rect(0, 0, w, h, t.bg));
    if (c.img('image')) {
      duoPhoto(c, 'image', 0, 0, w, h);
      s.add(rect(0, 0, w, h, mix(t.bg, '#000000', 0.1), { opacity: 0.8 }));
    } else {
      s.add(rect(0, 0, w, h, linear(c, 0, 0, 0, h, [[0, t.bg], [1, mix(t.bg, t.bg2, 0.8)]])));
    }
    brandMark(c, m, m * 0.7, 44 * k);
    dateChip(c, v.dateTag, w - m, m * 0.7, 15 * k);

    const items = rows(v.items, 7);
    const leftW = wide ? w * 0.38 : w - m * 2;
    const titleTop = wide ? h * 0.28 : m * 0.7 + 44 * k + 64 * k;
    const title = layout(fonts, 'poppins-700', v.title, { width: wide ? leftW : w - m * 2 - 120 * k, size: (wide ? 96 : 92) * k, minSize: 40 * k, maxLines: wide ? 4 : 2, lh: 1.05 });
    s.add(draw(fonts, title, m, titleTop, { fill: '#fff' }));
    // Arrow badge
    const ab = 88 * k;
    const abx = wide ? m + 0 : w - m - ab, aby = wide ? titleTop + title.height + 30 * k : titleTop + 6 * k;
    s.add(`<circle cx="${abx + ab / 2}" cy="${aby + ab / 2}" r="${ab / 2}" fill="${t.accent}"/>`);
    s.add(arrowUpRight(abx + ab * 0.28, aby + ab * 0.28, ab * 0.44, t.onAccent, 3.4 * k));

    // List area
    const lx = wide ? w * 0.47 : m;
    const lw = wide ? w - lx - m : w - m * 2;
    const ly = wide ? m : titleTop + title.height + 50 * k;
    const lb = h - (wide ? m : m + 70 * k);
    const n = Math.max(1, items.length);
    const gap = 22 * k;
    const ch = Math.min(wide ? 240 * k : 230 * k, (lb - ly - gap * (n - 1)) / n);
    const totalH = ch * n + gap * (n - 1);
    const y0 = wide ? ly + (lb - ly - totalH) / 2 : ly;
    items.forEach((row, i) => {
      const y = y0 + i * (ch + gap);
      s.add(rect(lx, y, lw, ch, '#ffffff', { rx: 26 * k }));
      const bx = lx + ch * 0.1, bs = ch * 0.8;
      s.add(rect(bx, y + ch * 0.1, bs, bs, i % 3 === 2 ? '#454a52' : t.accent, { rx: 18 * k }));
      const dsz = Math.min(bs * 0.42, 52 * k);
      const dt = layout(fonts, 'poppins-700', row[0] || '', { width: bs - 12 * k, size: dsz, minSize: 14 * k, maxLines: 1 });
      s.add(draw(fonts, dt, bx + bs / 2, y + ch / 2 - dt.height / 2, { fill: i % 3 === 2 ? '#fff' : t.onAccent, align: 'center' }));
      const tx = bx + bs + 28 * k, tw = lx + lw - tx - 34 * k;
      const ink = mix(t.bg, '#000000', 0.5);
      const hasDesc = !!row[2];
      const tt = layout(fonts, 'poppins-600', row[1] || '', { width: tw, size: 36 * k, minSize: 18 * k, maxLines: 2, lh: 1.15 });
      const dd = hasDesc ? layout(fonts, 'poppins-400', row[2], { width: tw, size: 22 * k, minSize: 13 * k, maxLines: 3, maxHeight: ch - tt.height - 36 * k, lh: 1.3 }) : null;
      const blockH = tt.height + (dd ? 8 * k + dd.height : 0);
      let ty = y + (ch - blockH) / 2;
      s.add(draw(fonts, tt, tx, ty, { fill: ink }));
      if (dd) s.add(draw(fonts, dd, tx, ty + tt.height + 8 * k, { fill: '#555b66' }));
      s.add(arrowUpRight(lx + lw - 46 * k, y + 20 * k, 26 * k, '#6b7280', 2.2 * k));
    });
    footerCta(c, v.cta, v.url, m, h - m * 0.7, k, '#fff');
  },
};

/** Speaker / guest / team member highlight. */
export const speaker: Template = {
  id: 'speaker',
  name: 'Speaker spotlight',
  category: 'Events',
  description: 'Portrait of a guest with name, role and a short bio.',
  themes: ['sunburst', 'navy', 'plum', 'ember'],
  fields: [
    { key: 'title', label: 'Title', type: 'text', default: 'Speaker *Spotlight.*', max: 36 },
    { key: 'name', label: 'Name', type: 'text', default: 'Kofi Boateng.', max: 36 },
    { key: 'role', label: 'Role', type: 'text', default: 'CEO, Boateng Construction', max: 50 },
    { key: 'bio', label: 'Bio', type: 'textarea', default: 'Discover how to build trust, win contracts and make a mark in a competitive market with clear and authentic storytelling.', max: 220 },
    { key: 'photo', label: 'Portrait photo', type: 'image' },
    { key: 'image', label: 'Background photo (optional)', type: 'image' },
    { key: 'date', label: 'Date tag', type: 'text', default: '12th – 14th September 2025', max: 34 },
    { key: 'cta', label: 'Button', type: 'text', default: 'Contact us:', max: 20 },
    { key: 'url', label: 'Website', type: 'text', default: '', max: 40 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const m = m72(k);
    const wide = shape === 'wide';
    s.add(rect(0, 0, w, h, t.bg));
    if (c.img('image')) {
      duoPhoto(c, 'image', 0, 0, w, h);
      s.add(rect(0, 0, w, h, linear(c, 0, 0, 0, h, [[0, t.bg, 0.5], [1, t.bg, 0.8]])));
    } else s.add(rect(0, 0, w, h, linear(c, 0, 0, w, h, [[0, t.bg], [1, t.bg2]])));
    brandMark(c, m, m * 0.7, 44 * k);
    dateChip(c, v.date, w - m, m * 0.7, 15 * k);

    const card = t.accent2;
    const cardInk = '#ffffff';
    if (wide) {
      const px = w - m - w * 0.34, py = m * 1.6, pw = w * 0.34, ph = h - py - m * 1.5;
      duoPhotoPortrait(c, px, py, pw, ph);
      const tw = px - m * 2;
      const title = layout(fonts, 'poppins-700', v.title, { width: tw, size: 96 * k, minSize: 40 * k, maxLines: 3, lh: 1.05 });
      s.add(draw(fonts, title, m, py, { fill: '#fff', accent: t.accent }));
      const cy = py + title.height + 40 * k;
      const cardH = Math.min(h - cy - m * 1.5, 420 * k);
      s.add(rect(m, cy, tw, cardH, card, { rx: 28 * k }));
      cardText(c, m + 36 * k, cy + 36 * k, tw - 72 * k, cardH - 72 * k, cardInk);
    } else {
      const title = layout(fonts, 'poppins-700', v.title, { width: w - m * 2, size: 120 * k, minSize: 50 * k, maxLines: 2, lh: 1.02 });
      const ty = shape === 'tall' ? h * 0.16 : m * 0.7 + 44 * k + 70 * k;
      s.add(draw(fonts, title, m, ty, { fill: '#fff', accent: t.accent }));
      const cy = ty + title.height + (shape === 'tall' ? 100 : 56) * k;
      const ch = Math.min(h - cy - m * 1.6, (shape === 'tall' ? 560 : 440) * k);
      s.add(rect(m, cy, w - m * 2, ch, card, { rx: 30 * k }));
      const pw = (w - m * 2) * 0.4, ph = ch * 1.12;
      duoPhotoPortrait(c, w - m - pw - 0, cy - (ph - ch) * 0.9, pw, ph);
      cardText(c, m + 40 * k, cy + 36 * k, (w - m * 2) * 0.54 - 40 * k, ch - 72 * k, cardInk);
    }
    footerCta(c, v.cta, v.url, m, h - m * 0.7, k, '#fff');

    function duoPhotoPortrait(cc: typeof c, x: number, y: number, ww: number, hh: number) {
      photo(cc, 'photo', x, y, ww, hh, { rx: 26 * k });
    }
    function cardText(cc: typeof c, x: number, y: number, ww: number, hh: number, ink: string) {
      const name = layout(fonts, 'poppins-700', v.name, { width: ww, size: 44 * k, minSize: 22 * k, maxLines: 2, lh: 1.1 });
      const role = layout(fonts, 'poppins-500', v.role, { width: ww, size: 22 * k, minSize: 13 * k, maxLines: 2, lh: 1.25 });
      const bio = layout(fonts, 'poppins-400', v.bio, { width: ww, size: 24 * k, minSize: 13 * k, maxLines: 8, maxHeight: Math.max(40 * k, hh - name.height - role.height - 28 * k), lh: 1.35 });
      cc.s.add(draw(fonts, name, x, y, { fill: ink }));
      cc.s.add(draw(fonts, role, x, y + name.height + 4 * k, { fill: mix(ink, cc.t.accent, 0.6) }));
      cc.s.add(draw(fonts, bio, x, y + name.height + role.height + 24 * k, { fill: 'rgba(255,255,255,.85)' }));
    }
  },
};

