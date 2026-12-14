// Renders every template in every format with very long and with empty copy. Run after tests/build-engine.sh.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch(); const pg = await b.newPage();
await pg.setContent('<body></body>'); await pg.addScriptTag({ path: 'out/harness.js' });
const meta = await pg.evaluate(() => window.meta);
const long = 'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt '.repeat(8);
let crashes = 0, shortened = 0;
for (const t of meta.templates) for (const f of meta.formats) for (const mode of ['long', 'empty']) {
  const r = await pg.evaluate(([t, f, mode, long]) => {
    const ids = ['headline','title','sub','body','summary','lines','items','name','role','bio','chip','value','note','cta','url','tag','footer','date','dateTag','author','authorRole','badgeA','badgeB','contact1','contact2','text','text2','kicker','subtitle','lead','label','category','handle','site','phone','partner','yes','no','roles','link','hashtag','stat','statLabel','source','presenter','tag2'];
    const vals = {}; for (const k of ids) vals[k] = mode === 'long' ? long : '';
    try { return { ok: true, warnings: window.run(t, f, vals, {}).warnings }; } catch (e) { return { ok: false, e: String(e) }; }
  }, [t, f, mode, long]);
  if (!r.ok) { crashes++; console.log('CRASH', t, f, mode, r.e); } else if (mode === 'long' && r.warnings.length) shortened++;
}
console.log(`${meta.templates.length} templates × ${meta.formats.length} formats × 2 inputs → crashes: ${crashes}, long copy shortened with a warning: ${shortened}`);
await b.close();
