// Test-only: a FontSet backed by the browser's own fonts (Inter etc. installed on this machine), so layout can be
// verified without opentype.js. Production uses createOutlineFonts (outlined paths).
import { renderDesign } from '../../src/lib/studio/render';
import { TEMPLATES, defaultValues } from '../../src/lib/studio/templates';
import { FORMATS } from '../../src/lib/studio/formats';
import type { FontKey, FontSet } from '../../src/lib/studio/fonts';

const FAMILY: Record<string, [string, number]> = {
  inter: ['Inter', 0], poppins: ['Inter', 0], montserrat: ['Inter', 0], redhat: ['Inter', 0], barlow: ['Inter', 0], playfair: ['Lora', 0],
};
function css(k: FontKey): [string, number] {
  const [fam, w] = k.split('-');
  return [FAMILY[fam][0], Number(w)];
}
const cv = document.createElement('canvas').getContext('2d')!;
const fonts: FontSet = {
  width(k, text, size) { const [f, w] = css(k); cv.font = `${w} ${size}px "${f}"`; return cv.measureText(text).width; },
  draw(k, text, x, y, size, fill, o = {}) {
    const [f, w] = css(k);
    const sk = o.skew ? ` transform="skewX(${-o.skew})"` : '';
    return `<g transform="translate(${x} ${y})"><text${sk} font-family="${f}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${o.anchor ?? 'start'}">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></g>`;
  },
  missing() { return []; },
};

(window as any).run = (templateId: string, formatId: string, values: any, images: any, themeId?: string, overrides?: any) =>
  renderDesign({ templateId, formatId, values: { ...defaultValues(TEMPLATES.find((t) => t.id === templateId)!), ...values }, themeId, overrides, brand: { name: 'Followme', handle: '@followme', url: 'www.followme.com', tagline: '', logo: null }, fonts, images });
(window as any).meta = { templates: TEMPLATES.map((t) => t.id), formats: FORMATS.map((f) => f.id) };
