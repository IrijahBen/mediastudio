// Copies the .woff files the design engine needs from node_modules/@fontsource into /public/fonts.
// opentype.js reads .woff (not .woff2), and exports use outlined text so PNG/SVG match on every device.
// Each family ships a "latin" and a "latin-ext" file; latin-ext carries the Naira sign (₦) and other currency symbols.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'fonts');
mkdirSync(out, { recursive: true });

const FAMILIES = {
  inter: [400, 500, 600, 700],
  poppins: [400, 500, 600, 700, 800],
  montserrat: [800, 900],
  'red-hat-display': [700, 900],
  'barlow-condensed': [800],
  'playfair-display': [600],
};

let copied = 0, missing = 0;
for (const [pkg, weights] of Object.entries(FAMILIES)) {
  for (const w of weights) {
    // cyrillic is only shipped by some families (Inter, Montserrat); Poppins text falls back to Inter for it.
    for (const subset of ['latin', 'latin-ext', 'cyrillic']) {
      const file = `${pkg}-${subset}-${w}-normal.woff`;
      const from = join(root, 'node_modules', '@fontsource', pkg, 'files', file);
      if (existsSync(from)) { copyFileSync(from, join(out, file)); copied++; }
      else if (subset !== 'cyrillic') { missing++; console.warn(`[fonts] missing ${file} — run npm install`); }
    }
  }
}
console.log(`[fonts] copied ${copied} font files${missing ? `, ${missing} missing` : ''}`);
