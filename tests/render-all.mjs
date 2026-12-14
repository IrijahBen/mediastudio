import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const b = await chromium.launch();
const pg = await b.newPage();
await pg.setContent('<html><body></body></html>');
await pg.addScriptTag({ path: 'out/harness.js' });
const data = (f, m) => `data:${m};base64,` + fs.readFileSync(f).toString('base64');
const photo = { href: data('harness/photo.jpg', 'image/jpeg'), w: 1600, h: 1200, fx: .5, fy: .5 };
const person = { href: data('harness/person.jpg', 'image/jpeg'), w: 600, h: 800, fx: .5, fy: .3 };
const meta = await pg.evaluate(() => window.meta);
const only = process.argv[2], fmts = process.argv[3]?.split(',') ?? meta.formats;
for (const t of meta.templates) {
  if (only && only !== 'all' && only !== t) continue;
  for (const f of fmts) {
    for (const withImg of [true, false]) {
      if (!withImg && f !== 'portrait') continue;
      const imgs = withImg ? { image: photo, photo: person, authorPhoto: person } : {};
      const r = await pg.evaluate(([t, f, i]) => window.run(t, f, {}, i), [t, f, imgs]);
      const v = await b.newPage({ viewport: { width: r.width, height: r.height } });
      await v.setContent(`<body style="margin:0">${r.svg}</body>`);
      await v.screenshot({ path: `out/${t}-${f}${withImg ? '' : '-noimg'}.png` });
      await v.close();
      if (r.warnings.length) console.log(t, f, r.warnings);
    }
  }
}
await b.close();
