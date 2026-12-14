// Fonts. Text is outlined to vector paths so a design looks identical in the preview, in PNG/JPG and in SVG,
// on any device, with no font installed. Each family is loaded from /fonts/*.woff (copied from @fontsource
// by scripts/copy-fonts.mjs): "latin" first, then "latin-ext" for symbols such as the Naira sign ₦.

export type FontKey =
  | 'inter-400' | 'inter-500' | 'inter-600' | 'inter-700'
  | 'poppins-400' | 'poppins-500' | 'poppins-600' | 'poppins-700' | 'poppins-800'
  | 'montserrat-800' | 'montserrat-900'
  | 'redhat-700' | 'redhat-900'
  | 'barlow-800' | 'playfair-600';

export const FONT_FILES: Record<FontKey, { pkg: string; weight: number }> = {
  'inter-400': { pkg: 'inter', weight: 400 }, 'inter-500': { pkg: 'inter', weight: 500 },
  'inter-600': { pkg: 'inter', weight: 600 }, 'inter-700': { pkg: 'inter', weight: 700 },
  'poppins-400': { pkg: 'poppins', weight: 400 }, 'poppins-500': { pkg: 'poppins', weight: 500 },
  'poppins-600': { pkg: 'poppins', weight: 600 }, 'poppins-700': { pkg: 'poppins', weight: 700 },
  'poppins-800': { pkg: 'poppins', weight: 800 },
  'montserrat-800': { pkg: 'montserrat', weight: 800 }, 'montserrat-900': { pkg: 'montserrat', weight: 900 },
  'redhat-700': { pkg: 'red-hat-display', weight: 700 }, 'redhat-900': { pkg: 'red-hat-display', weight: 900 },
  'barlow-800': { pkg: 'barlow-condensed', weight: 800 }, 'playfair-600': { pkg: 'playfair-display', weight: 600 },
};

export interface DrawOpts {
  anchor?: 'start' | 'middle' | 'end';
  /** Horizontal skew in degrees (fake italic). */
  skew?: number;
  opacity?: number;
}

/** What templates talk to. The browser implementation outlines text; tests can supply their own. */
export interface FontSet {
  width(font: FontKey, text: string, size: number): number;
  /** SVG markup for one line of text with its baseline at y. */
  draw(font: FontKey, text: string, x: number, y: number, size: number, fill: string, o?: DrawOpts): string;
  /** Characters no loaded font can draw (shown to the user as a warning). */
  missing(font: FontKey, text: string): string[];
}

type OT = import('opentype.js').Font;
const OPTS = { features: { liga: false, rlig: false } };

const f2 = (n: number) => Math.round(n * 100) / 100;

/** Split text into runs by which font file covers each character. */
function runs(fonts: OT[], text: string): { font: OT | null; text: string }[] {
  const out: { font: OT | null; text: string }[] = [];
  for (const ch of text) {
    const font = ch === '\n' ? fonts[0] : fonts.find((f) => f.charToGlyphIndex(ch) > 0) ?? (/\s/.test(ch) ? fonts[0] : null);
    const last = out[out.length - 1];
    if (last && last.font === font) last.text += ch; else out.push({ font, text: ch });
  }
  return out;
}

export function createOutlineFonts(loaded: Map<FontKey, OT[]>): FontSet {
  const get = (k: FontKey) => loaded.get(k) ?? loaded.get('inter-700')!;
  const width = (k: FontKey, text: string, size: number) =>
    runs(get(k), text).reduce((w, r) => w + (r.font ? r.font.getAdvanceWidth(r.text, size, OPTS) : 0), 0);
  return {
    width,
    missing(k, text) {
      const set = new Set<string>();
      for (const r of runs(get(k), text)) if (!r.font) for (const ch of r.text) set.add(ch);
      return [...set];
    },
    draw(k, text, x, y, size, fill, o = {}) {
      const total = width(k, text, size);
      let cx = o.anchor === 'middle' ? -total / 2 : o.anchor === 'end' ? -total : 0;
      let d = '';
      for (const r of runs(get(k), text)) {
        if (!r.font) continue;
        d += r.font.getPath(r.text, cx, 0, size, OPTS).toPathData(2);
        cx += r.font.getAdvanceWidth(r.text, size, OPTS);
      }
      if (!d) return '';
      const sk = o.skew ? ` skewX(${-o.skew})` : '';
      return `<path d="${d}" fill="${fill}"${o.opacity != null && o.opacity < 1 ? ` opacity="${o.opacity}"` : ''} transform="translate(${f2(x)} ${f2(y)})${sk}"/>`;
    },
  };
}

let cache: Promise<FontSet> | undefined;

/** Load every font once per page. Fonts that fail to load fall back to Inter Bold rather than breaking the studio. */
export function loadFonts(base = '/fonts'): Promise<FontSet> {
  if (!cache) {
    cache = (async () => {
      const mod: any = await import('opentype.js');
      const opentype: typeof import('opentype.js') = mod.default ?? mod;
      const loaded = new Map<FontKey, OT[]>();
      const parseOne = async (url: string): Promise<OT | null> => {
        try {
          const res = await fetch(url);
          if (!res.ok) return null;
          const font = opentype.parse(await res.arrayBuffer());
          // Contextual GSUB lookups can break opentype.js; glyph choice + GPOS kerning are all we need.
          try { delete (font.tables as any).gsub; } catch { /* ignore */ }
          return font;
        } catch { return null; }
      };
      await Promise.all(
        (Object.keys(FONT_FILES) as FontKey[]).map(async (key) => {
          const { pkg, weight } = FONT_FILES[key];
          const files = await Promise.all(
            ['latin', 'latin-ext', 'cyrillic'].map((s) => parseOne(`${base}/${pkg}-${s}-${weight}-normal.woff`)),
          );
          const ok = files.filter((f): f is OT => !!f);
          // Families without Cyrillic borrow Inter's, at the nearest weight, so Russian/Ukrainian copy still draws.
          if (pkg !== 'inter' && !files[2]) {
            const iw = [400, 500, 600, 700].reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
            const fb = await parseOne(`${base}/inter-cyrillic-${iw}-normal.woff`);
            if (fb) ok.push(fb);
          }
          if (ok.length) loaded.set(key, ok);
        }),
      );
      if (!loaded.has('inter-700')) {
        cache = undefined;
        throw new Error('Fonts are missing from /public/fonts. Run "npm install" (it copies them) or "node scripts/copy-fonts.mjs".');
      }
      return createOutlineFonts(loaded);
    })();
  }
  return cache;
}
