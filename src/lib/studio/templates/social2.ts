import type { Template } from '../types';
import { brandMark, linear, photo, pill, rect } from '../scene';
import { mix } from '../themes';
import { draw, layout } from '../typeset';
import { clipCircle, icon, lines, poly, quoteMark, r2 } from './shared';

/* ---------------------------------------------------------------------------------------------
 * Quote card: photo with an angled, see-through panel. Original text + a translation underneath.
 * Also a "cover" layout for a title over a group photo.
 * ------------------------------------------------------------------------------------------- */
export const quotecard: Template = {
  id: 'quotecard',
  name: 'Quote card',
  category: 'Social',
  description: 'Speaker quote or cover title on an angled see-through panel, with an optional translation line.',
  themes: ['verdant', 'cobalt', 'ember', 'plum'],
  fields: [
    { key: 'layout', label: 'Layout', type: 'select', default: 'quote', options: [{ value: 'quote', label: 'Quote (person photo)' }, { value: 'cover', label: 'Cover (group photo + title)' }] },
    { key: 'text', label: 'Quote / title', type: 'textarea', default: 'The deeper we understand and respect each other’s cultures, the easier it becomes to connect. Do not be afraid to take the first step.', max: 380 },
    { key: 'text2', label: 'Translation (optional)', type: 'textarea', default: '', max: 380, help: 'A second language shown smaller below. Cyrillic and Latin letters both work.' },
    { key: 'name', label: 'Name', type: 'text', default: 'Marina Dzhashi', max: 40 },
    { key: 'role', label: 'Role', type: 'text', default: 'Guest speaker', max: 40 },
    { key: 'image', label: 'Photo', type: 'image' },
    { key: 'tag', label: 'Logo tag line', type: 'text', default: 'Global', max: 16, help: 'The small outlined label under the brand name.' },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape, brand } = c;
    const wide = shape === 'wide';
    const m = 56 * k;
    const cover = v.layout === 'cover';
    const panel = mix(t.accent, '#000000', t.accent === '#ffffff' ? 0.5 : 0.16);
    s.add(rect(0, 0, w, h, t.bg));
    photo(c, 'image', 0, 0, w, h);
    s.add(rect(0, 0, w, h, 'rgba(0,0,0,.12)'));

    // brand lockup, top left
    const name = (brand.name || 'Your Brand').trim();
    if (c.img('brand.logo')) {
      const img = c.img('brand.logo')!; const lh = 58 * k;
      s.add(`<image href="${img.href}" x="${r2(m)}" y="${r2(m * 0.7)}" width="${r2(img.w * lh / img.h)}" height="${r2(lh)}"/>`);
    } else {
      s.add(fonts.draw('inter-700', name, m, m * 0.7 + 30 * k, 34 * k, '#fff'));
      const tg = (v.tag || '').trim();
      if (tg) {
        const sz = 15 * k, tw = fonts.width('inter-600', tg, sz) + 22 * k;
        s.add(rect(m + 2 * k, m * 0.7 + 42 * k, tw, 26 * k, 'none', { rx: 8 * k, stroke: 'rgba(255,255,255,.9)', sw: 1.6 * k }));
        s.add(fonts.draw('inter-600', tg, m + 2 * k + tw / 2, m * 0.7 + 42 * k + 18 * k, sz, '#fff', { anchor: 'middle' }));
      }
    }

    if (cover) {
      const y0 = wide ? h * 0.52 : h * 0.58, slope = wide ? h * 0.06 : h * 0.07;
      s.add(poly([[0, y0 - slope * 1.6], [w * 0.62, y0 - slope * 0.2], [0, y0 + h * 0.08]], t.accent2, 0.45));
      s.add(poly([[0, y0], [w, y0 + slope], [w, h], [0, h]], panel, 0.93));
      const left = m, colW = w - m * 2;
      const top = y0 + slope + 30 * k;
      const bottom = h - m * 0.9;
      const t2 = (v.text2 || '').trim();
      const sub = t2 ? layout(fonts, 'inter-500', t2, { width: colW, size: 28 * k, minSize: 14 * k, maxLines: 3, lh: 1.25, upper: true }) : null;
      const head = layout(fonts, 'inter-700', v.text, { width: colW, size: (wide ? 50 : 66) * k, minSize: 24 * k, maxLines: 4, maxHeight: bottom - top - (sub ? sub.height + 22 * k : 0), lh: 1.12, upper: true });
      if (head.cut) s.warn('Title is too long and was shortened.');
      s.add(draw(fonts, head, left, top, { fill: '#fff' }));
      if (sub) s.add(draw(fonts, sub, left, top + head.height + 22 * k, { fill: 'rgba(255,255,255,.88)' }));
      return;
    }

    // quote layout: the panel is sized to its text and sits at the bottom (or centred, in wide)
    const px = wide ? m : m * 0.9, pw = wide ? w * 0.6 : w - m * 1.8;
    const sl = pw * 0.05, inner = 34 * k, q = 70 * k;
    const left = px + sl + inner, colW = pw - sl * 2 - inner * 2;
    const maxPh = wide ? h * 0.74 : h * (shape === 'tall' ? 0.5 : 0.52);
    const availText = maxPh - inner * 2 - q - 18 * k;
    const t2 = (v.text2 || '').trim();
    const sub = t2 ? layout(fonts, 'inter-400', t2, { width: colW, size: 28 * k, minSize: 12 * k, maxLines: 6, maxHeight: availText * 0.42, lh: 1.32 }) : null;
    const head = layout(fonts, 'inter-500', v.text, { width: colW, size: (wide ? 38 : 38) * k, minSize: 14 * k, maxLines: 10, maxHeight: availText - (sub ? sub.height + 22 * k : 0), lh: 1.3 });
    if (head.cut) s.warn('Quote is too long and was shortened.');
    if (sub?.cut) s.warn('Translation is too long and was shortened.');
    const ph = Math.min(maxPh, inner * 2 + q + 18 * k + head.height + (sub ? sub.height + 22 * k : 0));
    const py = wide ? (h - ph) / 2 + 20 * k : h - m * 1.0 - ph;
    s.add(poly([[px - 14 * k, py - 22 * k], [px + pw * 0.7, py - 22 * k], [px + pw * 0.7 - sl, py + ph * 0.28], [px - 14 * k - sl, py + ph * 0.28]], t.accent2, 0.35));
    s.add(poly([[px + sl, py], [px + pw, py], [px + pw - sl, py + ph], [px, py + ph]], panel, 0.9));

    // name plate sits on the panel's upper-left corner
    const nm = (v.name || '').trim(), role = (v.role || '').trim();
    if (nm) {
      const ns = 26 * k, rs = 19 * k;
      const bw = Math.max(fonts.width('inter-700', nm, ns), role ? fonts.width('inter-500', role, rs) : 0) + 44 * k;
      const bh = (role ? 92 : 62) * k;
      const bx = px + sl + 6 * k, by = py - bh - 10 * k;
      s.add(rect(bx, by, bw, bh, mix(panel, '#000000', 0.12), { rx: 6 * k }));
      s.add(fonts.draw('inter-700', nm, bx + 22 * k, by + 24 * k + ns * 0.36 + 6 * k, ns, '#fff'));
      if (role) s.add(fonts.draw('inter-500', role, bx + 22 * k, by + 66 * k, rs, 'rgba(255,255,255,.85)'));
    }

    s.add(quoteMark(left, py + inner, q, '#fff'));
    const top = py + inner + q + 18 * k;
    s.add(draw(fonts, head, left, top, { fill: '#fff' }));
    if (sub) {
      s.add(rect(left, top + head.height + 8 * k, colW * 0.12, 3 * k, 'rgba(255,255,255,.6)'));
      s.add(draw(fonts, sub, left, top + head.height + 22 * k, { fill: 'rgba(255,255,255,.86)' }));
    }
  },
};

/* ---------------------------------------------------------------------------------------------
 * Hiring pop-up: a magnifier over blurred job cards, with a "pop-up" dialog inside the lens.
 * ------------------------------------------------------------------------------------------- */
export const hiring: Template = {
  id: 'hiring',
  name: 'Hiring pop-up',
  category: 'Marketing',
  description: 'Recruitment post: a magnifying glass over job cards with a pop-up question and two buttons.',
  themes: ['slate', 'cobalt', 'ember', 'plum'],
  fields: [
    { key: 'title', label: 'Title', type: 'textarea', default: 'Your Company\nIs Hiring!', max: 60 },
    { key: 'subtitle', label: 'Question', type: 'textarea', default: 'Are you the candidate we have been looking for?', max: 90 },
    { key: 'yes', label: 'Main button', type: 'text', default: 'Yes!', max: 14 },
    { key: 'no', label: 'Second button', type: 'text', default: 'Maybe later', max: 14 },
    { key: 'roles', label: 'Job cards behind the lens (one per line)', type: 'textarea', default: 'Content Writer | Lagos\nSite Engineer | Abuja\nSocial Media Lead | Remote\nAccounts Officer | Lagos', max: 240, help: 'Format: Role | Place. They are blurred, so keep them short.' },
    { key: 'link', label: 'Link', type: 'text', default: '', max: 30, help: 'Blank uses the brand website.' },
    { key: 'handle', label: 'Social handle', type: 'text', default: '', max: 30, help: 'Blank uses the brand handle.' },
    { key: 'hashtag', label: 'Hashtag', type: 'text', default: '#NowHiring', max: 26 },
  ],
  render(c) {
    const { s, w, h, k, t, v, fonts, shape, brand } = c;
    const wide = shape === 'wide';
    const m = 50 * k;
    s.add(rect(0, 0, w, h, linear(c, 0, 0, w, h, [[0, mix(t.bg, '#ffffff', 0.08)], [1, mix(t.bg2, '#000000', 0.2)]])));
    // faint grid on the upper part
    let grid = '';
    const gs = 64 * k;
    for (let x = 0; x < w; x += gs) grid += `M${r2(x)} 0V${r2(h * 0.5)}`;
    for (let y = 0; y < h * 0.5; y += gs) grid += `M0 ${r2(y)}H${r2(w)}`;
    s.add(`<path d="${grid}" stroke="#fff" stroke-opacity=".06" stroke-width="${r2(1.5 * k)}" fill="none"/>`);

    brandMark(c, m, m * 0.8, 44 * k, { tile: t.accent });
    const cx = wide ? w * 0.5 : w / 2;
    const R = Math.min(w * 0.36, h * (wide ? 0.34 : 0.3));
    const cy = wide ? h * 0.46 : h * 0.43;

    // job cards (drawn twice: blurred outside the lens, larger and sharper inside it)
    const roles = lines(v.roles, 6).map((l) => l.split('|').map((p) => p.trim()));
    const cardsAt = (scale: number, blur: number, tint: number) => {
      const f = s.id('bl');
      s.defs.push(`<filter id="${f}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${r2(blur)}"/></filter>`);
      const pos: [number, number, number][] = wide
        ? [[0.12, 0.18, -7], [0.88, 0.2, 6], [0.1, 0.78, 5], [0.9, 0.8, -6], [0.5, 0.05, 3], [0.5, 0.95, -3]]
        : [[0.2, 0.12, -9], [0.82, 0.16, 7], [0.12, 0.52, 5], [0.9, 0.6, -6], [0.28, 0.9, -5], [0.78, 0.92, 6]];
      let g = `<g filter="url(#${f})" transform="translate(${r2(cx)} ${r2(cy)}) scale(${scale}) translate(${r2(-cx)} ${r2(-cy)})">`;
      pos.forEach(([px, py, rot], i) => {
        const cw = (wide ? 380 : 470) * k, ch = (wide ? 150 : 200) * k;
        const x = w * px - cw / 2, y = h * py - ch / 2;
        const role = roles[i % Math.max(1, roles.length)] ?? ['Open role', ''];
        g += `<g transform="rotate(${rot} ${r2(x + cw / 2)} ${r2(y + ch / 2)})"><rect x="${r2(x)}" y="${r2(y)}" width="${r2(cw)}" height="${r2(ch)}" rx="${r2(22 * k)}" fill="#fff" fill-opacity="${tint}"/>`
          + fonts.draw('poppins-700', role[0] ?? '', x + 28 * k, y + 56 * k, 30 * k, '#2a2d44')
          + fonts.draw('poppins-400', role[1] ?? '', x + 28 * k, y + 98 * k, 24 * k, '#6a6e8c')
          + `<rect x="${r2(x + 28 * k)}" y="${r2(y + ch - 52 * k)}" width="${r2(cw * 0.5)}" height="${r2(12 * k)}" rx="${r2(6 * k)}" fill="#8a8fb0" fill-opacity=".5"/></g>`;
      });
      return g + '</g>';
    };
    s.add(cardsAt(1, 7 * k, 0.78));

    // lens interior
    clipCircle(c, cx, cy, R);
    s.add(rect(cx - R, cy - R, R * 2, R * 2, mix(t.bg, '#ffffff', 0.84)));
    s.add(cardsAt(1.35, 2.5 * k, 0.9));

    // dialog
    const dw = R * 1.62, pad = R * 0.1;
    const tile = R * 0.3;
    const title = layout(fonts, 'poppins-700', v.title, { width: dw - pad * 2 - tile - R * 0.08, size: R * 0.13, minSize: R * 0.06, maxLines: 3, lh: 1.15 });
    const sub = layout(fonts, 'poppins-400', v.subtitle, { width: dw - pad * 2, size: R * 0.082, minSize: R * 0.05, maxLines: 3, lh: 1.3 });
    if (title.cut) s.warn('Title is too long and was shortened.');
    const yes = (v.yes || '').trim(), no = (v.no || '').trim();
    const btnH = R * 0.17;
    const head = Math.max(tile, title.height);
    const dh = pad + head + R * 0.06 + sub.height + (yes || no ? R * 0.08 + btnH : 0) + pad;
    const dx = cx - dw / 2, dy = cy - dh / 2;
    s.add(`<rect x="${r2(dx)}" y="${r2(dy)}" width="${r2(dw)}" height="${r2(dh)}" rx="${r2(R * 0.07)}" fill="#fff" stroke="rgba(0,0,0,.08)" stroke-width="${r2(2 * k)}"/>`);
    s.add(rect(dx + pad, dy + pad + (head - tile) / 2, tile, tile, '#c9ccd8', { rx: R * 0.05 }));
    s.add(icon('mail', dx + pad + tile * 0.22, dy + pad + (head - tile) / 2 + tile * 0.22, tile * 0.56, '#2a2d44', 2.2));
    s.add(draw(fonts, title, dx + pad + tile + R * 0.08, dy + pad + (head - title.height) / 2, { fill: '#232846' }));
    const sy = dy + pad + head + R * 0.06;
    s.add(draw(fonts, sub, dx + pad, sy, { fill: '#3a3f60' }));
    if (yes || no) {
      const by = sy + sub.height + R * 0.08;
      let bx = dx + pad;
      if (yes) bx += pill(c, bx, by, yes, { size: R * 0.075, h: btnH, fill: t.accent, ink: t.onAccent, font: 'poppins-600', padX: R * 0.13 }) + R * 0.07;
      if (no) pill(c, bx, by, no, { size: R * 0.075, h: btnH, fill: '#e1e2e8', ink: '#2a2d44', font: 'poppins-500', padX: R * 0.13 });
    }
    s.add('</g>');

    // lens rim + handle
    const rimId = s.id('rim');
    s.defs.push(`<linearGradient id="${rimId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f7"/><stop offset=".45" stop-color="#9a9cab"/><stop offset=".7" stop-color="#e9e9ee"/><stop offset="1" stop-color="#7d7f8f"/></linearGradient>`);
    s.add(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R + 10 * k)}" fill="none" stroke="url(#${rimId})" stroke-width="${r2(22 * k)}"/>`);
    s.add(`<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R - 2 * k)}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="${r2(3 * k)}"/>`);
    const hy = cy + R + 20 * k, hh = Math.max(40 * k, h - hy - (wide ? 0 : 150 * k));
    const hw = R * 0.19;
    const hid = s.id('hd');
    s.defs.push(`<linearGradient id="${hid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0c0c10"/><stop offset=".5" stop-color="#3a3a44"/><stop offset="1" stop-color="#0c0c10"/></linearGradient>`);
    if (!wide) s.add(`<rect x="${r2(cx - hw / 2)}" y="${r2(hy)}" width="${r2(hw)}" height="${r2(hh)}" rx="${r2(hw * 0.4)}" fill="url(#${hid})"/>`);

    // footer pill
    const link = (v.link || brand.url || '').trim(), handle = (v.handle || brand.handle || '').trim(), tagH = (v.hashtag || '').trim();
    const items: { ic: 'globe' | 'insta' | 'pin'; text: string }[] = [];
    if (link) items.push({ ic: 'globe', text: link });
    if (handle) items.push({ ic: 'insta', text: handle });
    if (tagH) items.push({ ic: 'pin', text: tagH });
    if (items.length) {
      const fh = 62 * k, fy = h - m - fh + (wide ? 4 * k : 0), fw = w - m * 2;
      s.add(rect(m, fy, fw, fh, 'rgba(255,255,255,.88)', { rx: fh / 2 }));
      const seg = fw / items.length;
      items.forEach((it, i) => {
        const lab = layout(fonts, 'poppins-500', it.text, { width: seg - 90 * k, size: 22 * k, minSize: 12 * k, maxLines: 1 });
        const x = m + seg * i + 30 * k;
        s.add(icon(it.ic, x, fy + fh / 2 - 12 * k, 24 * k, '#2a2d44', 2));
        s.add(draw(fonts, lab, x + 36 * k, fy + (fh - lab.height) / 2, { fill: '#2a2d44' }));
      });
    }
  },
};
