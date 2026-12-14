import type { Template } from '../types';
import { brandMark, check, linear, photo, pill, radial, rect } from '../scene';
import { mix } from '../themes';
import { draw, layout } from '../typeset';

/** Bold brand statement: headline, highlighted list lines, optional author badge. Dark or light. */
export const statement: Template = {
  id: 'statement',
  name: 'Bold statement',
  category: 'Social',
  description: 'Motivational / tips post. Big headline, highlighted lines, optional author badge.',
  themes: ['navy', 'cobalt', 'paper', 'emerald'],
  fields: [
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'Winning Mindset', max: 60 },
    { key: 'lines', label: 'Lines (one per line)', type: 'textarea', default: '*Eliminate* excuses.\n*Remove* distractions.\n*Embrace* opportunities.\n*Commit* to your goals.', max: 360, help: 'Stars mark the highlighted word.' },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'style', label: 'Style', type: 'select', default: 'dark', options: [{ value: 'dark', label: 'Dark (photo on top)' }, { value: 'light', label: 'Light (photo below)' }] },
    { key: 'author', label: 'Author name', type: 'text', default: '', max: 36 },
    { key: 'authorRole', label: 'Author role', type: 'text', default: '', max: 40 },
    { key: 'authorPhoto', label: 'Author photo', type: 'image' },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const m = 72 * k;
    const light = v.style === 'light';
    const wide = shape === 'wide';
    const bg = light ? '#ffffff' : t.bg;
    const ink = light ? t.bg : t.ink;
    const brandInk = light ? t.bg : '#fff';
    s.add(rect(0, 0, w, h, bg));

    // Photo placement
    let px = 0, py = 0, pw = w, ph = h;
    if (wide) { px = w * 0.5; pw = w - px; }
    else if (light) { py = h * 0.5; ph = h - py; }
    else { ph = h * (shape === 'tall' ? 0.58 : 0.62); }
    photo(c, 'image', px, py, pw, ph);
    if (wide) s.add(rect(px - 1, py, pw * 0.5, ph, linear(c, px, 0, px + pw * 0.5, 0, [[0, bg, 1], [1, bg, 0]])));
    else if (light) s.add(rect(0, py - 1, w, ph * 0.5, linear(c, 0, py, 0, py + ph * 0.5, [[0, bg, 1], [1, bg, 0]])));
    else {
      s.add(rect(0, 0, w, ph, 'rgba(0,0,0,.18)'));
      s.add(rect(0, ph * 0.35, w, h - ph * 0.35, linear(c, 0, ph * 0.35, 0, ph * 1.08, [[0, bg, 0], [1, bg, 1]])));
    }
    brandMark(c, wide ? m : light ? w / 2 - 110 * k : m, m * 0.62, 44 * k, { ink: brandInk, tile: t.accent });

    // Copy
    const colW = wide ? w * 0.46 : w - m * 2;
    const lines = (v.lines || '').split('\n').map((l: string) => l.trim()).filter(Boolean).join('\n');
    const author = (v.author || '').trim();
    const headTop = light ? (shape === 'tall' ? h * 0.14 : h * 0.17) : wide ? h * 0.2 : ph * (shape === 'tall' ? 0.86 : 0.78);
    const bottomLimit = h - (author && !light ? 210 * k : m);
    const lineSize = 46 * k;
    const lineBlock = layout(fonts, 'montserrat-800', lines, { width: colW, size: lineSize, minSize: 20 * k, maxLines: 7, lh: 1.42 });
    const gap = lines ? 30 * k : 0;
    const maxHead = Math.max(100 * k, (light ? h * 0.5 - 10 * k : bottomLimit) - headTop - lineBlock.height - gap);
    const head = layout(fonts, 'montserrat-900', v.headline, { width: colW, size: (wide ? 120 : 128) * k, minSize: 40 * k, maxLines: 4, maxHeight: Math.min(maxHead, h * 0.32), lh: 1.0 });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    s.add(draw(fonts, head, m, headTop, { fill: ink, accent: t.accent }));
    if (lines) {
      const ly = headTop + head.height + gap;
      if (light) s.add(draw(fonts, lineBlock, m, ly, { fill: ink, accent: t.accent, accentMode: 'color' }));
      else s.add(draw(fonts, lineBlock, m, ly, { fill: '#fff', accentMode: 'box', boxFill: t.accent, boxInk: t.onAccent }));
    }

    // Author badge
    if (author) {
      const r = 64 * k;
      const bx = w - m - r, by = h - m - r - (light ? 0 : 6 * k);
      s.add(`<circle cx="${bx}" cy="${by}" r="${r + 7 * k}" fill="${t.accent}"/>`);
      const imgOk = !!c.img('authorPhoto');
      if (imgOk) {
        const id = s.id('ac');
        s.defs.push(`<clipPath id="${id}"><circle cx="${bx}" cy="${by}" r="${r}"/></clipPath>`);
        s.add(`<g clip-path="url(#${id})">`);
        photo(c, 'authorPhoto', bx - r, by - r, r * 2, r * 2);
        s.add('</g>');
      } else s.add(`<circle cx="${bx}" cy="${by}" r="${r}" fill="${mix(t.bg, '#ffffff', 0.2)}"/>`);
      const nameW = Math.max(fonts.width('poppins-600', author, 26 * k), fonts.width('poppins-400', v.authorRole || '', 19 * k)) + 44 * k;
      const ny = by + r * 0.18;
      s.add(rect(bx - r - nameW + 20 * k, ny, nameW, (v.authorRole ? 84 : 58) * k, t.accent, { rx: 6 * k }));
      s.add(fonts.draw('poppins-600', author, bx - r - nameW + 42 * k, ny + 38 * k, 26 * k, t.onAccent));
      if (v.authorRole) s.add(fonts.draw('poppins-400', v.authorRole, bx - r - nameW + 42 * k, ny + 66 * k, 19 * k, t.onAccent));
    }
  },
};

/** Orange/blue call-to-action card over a photo. */
export const promo: Template = {
  id: 'promo',
  name: 'Promo card',
  category: 'Marketing',
  description: 'Photo with an accent card: headline, body text and a booking button.',
  themes: ['cobalt', 'navy', 'ember', 'emerald'],
  fields: [
    { key: 'headline', label: 'Headline', type: 'textarea', default: 'Dreaming of a beautiful home exterior?', max: 90 },
    { key: 'body', label: 'Body', type: 'textarea', default: 'Tell us what you have in mind and our team will turn it into a plan, a timeline and a clear quote.', max: 200 },
    { key: 'cta', label: 'Button', type: 'text', default: 'BOOK NOW!', max: 18 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'contact1', label: 'Contact 1', type: 'text', default: '', max: 36, help: 'Phone number, usually. Blank uses nothing.' },
    { key: 'contact2', label: 'Contact 2', type: 'text', default: '', max: 36, help: 'Email or handle. Blank uses the brand handle.' },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape, brand } = c;
    const m = 72 * k;
    const wide = shape === 'wide';
    s.add(rect(0, 0, w, h, t.bg));
    const px = wide ? w * 0.42 : 0, py = wide ? 0 : h * 0.12;
    photo(c, 'image', px, py, w - px, h - py - (wide ? 0 : 0));
    s.add(rect(px, py, w - px, h - py, wide ? linear(c, px, 0, px + (w - px) * 0.5, 0, [[0, t.bg, 0.95], [1, t.bg, 0]]) : linear(c, 0, py, 0, h, [[0, t.bg, 0.15], [0.35, t.bg, 0.55], [0.7, t.bg, 0.9], [1, t.bg, 0.97]])));
    s.add(rect(0, 0, w, h, radial(c, 0, 0, Math.max(w, h) * 0.6, [[0, t.bg2, 0.7], [1, t.bg2, 0]])));
    brandMark(c, m, m * 0.6, 42 * k);

    // Card
    const cw = wide ? w * 0.46 : w - m * 2 - (shape === 'tall' ? 0 : 60 * k);
    const cx = m;
    const padd = 48 * k;
    const head = layout(fonts, 'montserrat-800', v.headline, { width: cw - padd * 2, size: (wide ? 66 : 70) * k, minSize: 28 * k, maxLines: 5, maxHeight: h * 0.3, lh: 1.08 });
    if (head.cut) s.warn('Headline is too long and was shortened.');
    const cta = (v.cta || '').trim();
    const ctaH = cta ? 76 * k : 0;
    const cardH = padd + head.height + (cta ? 34 * k + ctaH : 0) + padd;
    const cy = wide ? (h - cardH) / 2 - 40 * k : (shape === 'tall' ? h * 0.2 : h * 0.17);
    s.add(`<rect x="${cx}" y="${cy}" width="${cw}" height="${cardH}" rx="${46 * k}" fill="${t.accent}"/>`);
    s.add(draw(fonts, head, cx + padd, cy + padd, { fill: t.onAccent }));
    if (cta) pill(c, cx + padd, cy + padd + head.height + 34 * k, cta, { size: 25 * k, h: ctaH, fill: '#fff', ink: mix(t.bg, '#000000', 0.2), font: 'poppins-700', padX: 44 * k });
    const bodyTop = cy + cardH + 36 * k;
    const body = layout(fonts, 'poppins-400', v.body, { width: cw, size: 27 * k, minSize: 16 * k, maxLines: 4, lh: 1.4 });
    s.add(draw(fonts, body, cx + 4 * k, bodyTop, { fill: 'rgba(255,255,255,.92)' }));

    // Contacts
    const contacts = [v.contact1, v.contact2 || (v.contact1 ? '' : '')].filter((x) => x && x.trim());
    const handle = (brand.handle || '').trim();
    if (!contacts.length && handle) contacts.push(handle);
    let rx = m;
    const yy = h - m - 54 * k;
    for (const text of contacts) rx += pill(c, rx, yy, text.trim(), { size: 22 * k, h: 60 * k, fill: '#fff', ink: mix(t.bg, '#000000', 0.25), font: 'poppins-500', padX: 28 * k }) + 16 * k;
  },
};

/** Checklist of features/benefits with a photo and an accent swoosh. */
export const checklist: Template = {
  id: 'checklist',
  name: 'Checklist',
  category: 'Marketing',
  description: 'Title with ticked feature pills and a photo.',
  themes: ['cobalt', 'navy', 'emerald', 'ember'],
  fields: [
    { key: 'title', label: 'Title', type: 'textarea', default: 'What you get', max: 60 },
    { key: 'items', label: 'Items (one per line)', type: 'textarea', default: 'Private swimming pool\nSpacious garage\nMini soccer field', max: 320, help: 'Up to 7 items.' },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'cta', label: 'Button (optional)', type: 'text', default: '', max: 18 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape } = c;
    const m = 72 * k;
    const wide = shape === 'wide';
    s.add(rect(0, 0, w, h, t.bg));
    brandMark(c, m, m * 0.6, 42 * k);

    const items = (v.items || '').split('\n').map((l: string) => l.trim()).filter(Boolean).slice(0, 7);
    const colW = wide ? w * 0.5 : w - m * 2;
    const title = layout(fonts, 'montserrat-800', v.title, { width: colW, size: (wide ? 92 : 88) * k, minSize: 36 * k, maxLines: 3, lh: 1.05 });
    const ty = wide ? h * 0.2 : m * 0.6 + 42 * k + 56 * k;
    s.add(draw(fonts, title, m, ty, { fill: t.ink }));

    // Picture + swoosh
    const iw = wide ? w * 0.4 : w * 0.78, ih = wide ? h * 0.8 : h * 0.34;
    const ix = wide ? w - iw - m : w - iw, iy = wide ? (h - ih) / 2 : h - ih;
    s.add(`<circle cx="${ix + iw * 0.08}" cy="${iy + ih * 0.12}" r="${Math.min(iw, ih) * 0.5}" fill="${t.accent}"/>`);
    photo(c, 'image', ix, iy, iw, ih, { rx: 40 * k });

    const listTop = ty + title.height + 44 * k;
    const avail = wide ? h - listTop - m : iy - listTop - 36 * k;
    const n = Math.max(1, items.length);
    const gap = 20 * k;
    const ph = Math.min(104 * k, (avail - gap * (n - 1)) / n);
    items.forEach((it: string, i: number) => {
      const y = listTop + i * (ph + gap);
      s.add(rect(m, y, colW, ph, 'rgba(255,255,255,.06)', { rx: ph / 2, stroke: 'rgba(255,255,255,.75)', sw: 2 * k }));
      const lab = layout(fonts, 'poppins-500', it, { width: colW - ph * 1.5 - 40 * k, size: Math.min(34 * k, ph * 0.38), minSize: 14 * k, maxLines: 1 });
      s.add(draw(fonts, lab, m + 34 * k, y + (ph - lab.height) / 2, { fill: t.ink }));
      s.add(check(m + colW - ph * 0.78, y + ph * 0.28, ph * 0.44, t.ink, 3 * k));
    });
    const cta = (v.cta || '').trim();
    if (cta) pill(c, m, h - m - 20 * k, cta, { size: 24 * k, h: 64 * k, fill: t.accent, ink: t.onAccent, font: 'poppins-700', padX: 40 * k });
  },
};
