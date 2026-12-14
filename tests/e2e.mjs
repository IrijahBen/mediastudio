import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const css = fs.readFileSync('../src/app/globals.css', 'utf8').replace(/@import[^;]+;/g, '');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

// in-memory API
const db = { assets: [], designs: [], patches: [], brands: [] };
let n = 0;
await page.route('**/*', async (route) => {
  const u = new URL(route.request().url()); const m = route.request().method();
  const json = (d, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(d) });
  if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset=utf8><style>${css}body{font-family:Inter,sans-serif}</style><div id=root></div>` });
  if (u.pathname.startsWith('/uploads/')) return route.fulfill({ contentType: u.pathname.endsWith('.png') ? 'image/png' : 'image/jpeg', body: fs.readFileSync('out/' + (u.pathname.includes('person') ? 'person.jpg' : 'photo.jpg')) });
  if (u.pathname.startsWith('/samples/')) return route.fulfill({ contentType: 'image/svg+xml', body: fs.readFileSync('../public' + u.pathname) });
  if (u.pathname === '/api/assets' && m === 'POST') { const a = { id: 'a' + ++n, url: '/uploads/photo.jpg', originalName: 'skyline.jpg', mime: 'image/jpeg', bytes: 123456, width: 1600, height: 1200, kind: 'image', createdAt: new Date().toISOString() }; db.assets.unshift(a); return json(a, 201); }
  if (u.pathname === '/api/assets') return json(db.assets);
  if (u.pathname === '/api/brands') return m === 'POST' ? json({ id: 'b1', ...JSON.parse(route.request().postData()), logo: null }, 201) : json(db.brands);
  if (u.pathname === '/api/designs' && m === 'POST') { const d = { id: 'd' + ++n, updatedAt: new Date().toISOString(), ...JSON.parse(route.request().postData()) }; db.designs.push(d); return json(d, 201); }
  if (u.pathname === '/api/designs') return json(db.designs);
  if (u.pathname === '/api/patches' && m === 'POST') { const d = { id: 'p' + ++n, updatedAt: new Date().toISOString(), source: null, ...JSON.parse(route.request().postData()) }; db.patches.push(d); return json(d, 201); }
  if (u.pathname === '/api/patches') return json(db.patches);
  return route.continue();
});

const step = (s) => console.log('•', s);
await page.goto('http://localhost/#studio');
await page.addScriptTag({ path: 'out/app.js' });
await page.waitForSelector('.canvas img', { timeout: 15000 }); step('studio preview rendered');
await page.waitForSelector('.tpl img.thumb'); step('template thumbnails rendered');
await page.screenshot({ path: 'out/ui-studio-templates.png' });

await page.click('.tpl:has-text("Announcement")');
await page.waitForTimeout(500);
// upload a photo through the real file input
await page.setInputFiles('input[type=file]', { name: 'skyline.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync('harness/photo.jpg') });
await page.waitForFunction(() => document.querySelector('.imgpick .pv')?.getAttribute('style')?.includes('/uploads/'), null, { timeout: 8000 }); step('image uploaded and attached');
await page.fill('textarea >> nth=0', 'Your next big\n*opportunity* starts here.');
await page.waitForTimeout(700);
await page.click('.chip:has-text("Landscape")'); await page.waitForTimeout(600);
await page.screenshot({ path: 'out/ui-studio-landscape.png' });
step('landscape format applied');

const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Download")')]);
const p1 = '/tmp/dl1.' + dl.suggestedFilename().split('.').pop(); await dl.saveAs(p1);
console.log('  downloaded', dl.suggestedFilename(), fs.statSync(p1).size, 'bytes');
const [dz] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('button:has-text("All sizes")')]);
await dz.saveAs('/tmp/all.zip'); console.log('  downloaded', dz.suggestedFilename(), fs.statSync('/tmp/all.zip').size, 'bytes');

await page.click('button:has-text("Save design")'); await page.waitForSelector('.statusbar >> text=Saved'); step('design saved (POST /api/designs)');
await page.click('[role=tab]:has-text("Look")'); await page.click('.sw >> nth=3'); await page.waitForTimeout(500);
await page.click('[role=tab]:has-text("Brand")'); await page.fill('.side input.in >> nth=0', 'Acme News'); await page.waitForTimeout(500);
await page.screenshot({ path: 'out/ui-studio-brand.png' });
console.log('errors so far:', errors.length ? errors : 'none');

// ---------- patcher
const p2 = await ctx.newPage(); p2.on('pageerror', (e) => errors.push('patcher pageerror: ' + e.message)); p2.on('console', (m) => { if (m.type() === 'error') errors.push('patcher console: ' + m.text()); });
await p2.route('**/*', async (route) => { const u = new URL(route.request().url());
  if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset=utf8><style>${css}</style><div id=root></div>` });
  if (u.pathname.startsWith('/uploads/')) return route.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync('harness/photo.jpg') });
  if (u.pathname.startsWith('/samples/')) return route.fulfill({ contentType: 'image/svg+xml', body: fs.readFileSync('../public' + u.pathname) });
  if (u.pathname === '/api/assets' && route.request().method() === 'POST') return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'a9', url: '/uploads/photo.jpg', originalName: 'skyline.jpg', mime: 'image/jpeg', bytes: 1, kind: 'image', createdAt: new Date().toISOString() }) });
  if (u.pathname.startsWith('/api/')) return route.fulfill({ contentType: 'application/json', body: '[]' });
  return route.continue(); });
await p2.setViewportSize({ width: 1440, height: 900 });
await p2.goto('http://localhost/#patcher'); await p2.addScriptTag({ path: 'out/app.js' });
await p2.waitForSelector('.pview canvas', { timeout: 15000 });
await p2.setInputFiles('input[type=file]', { name: 'skyline.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync('harness/photo.jpg') });
await p2.fill('.line input.in', 'CITY WATCH');
await p2.waitForFunction(() => /stitches/.test(document.querySelector('.statusbar')?.textContent || ''), null, { timeout: 90000 });
console.log('  patcher status:', (await p2.textContent('.statusbar')).replace(/\s+/g, ' ').slice(0, 90));
await p2.waitForTimeout(800);
await p2.screenshot({ path: 'out/ui-patcher-image.png' });
const [dd] = await Promise.all([p2.waitForEvent('download'), p2.click('button:has-text("DST")')]);
await dd.saveAs('/tmp/p.dst'); console.log('  DST bytes:', fs.statSync('/tmp/p.dst').size); step('image → lettering → digitize → DST export');
// svg sample + lettering
await p2.selectOption('select >> nth=0', 'city-police.svg'); await p2.waitForTimeout(6000);
await p2.screenshot({ path: 'out/ui-patcher-sample.png' });
console.log('ALL ERRORS:', errors.length ? errors : 'none');
await b.close();
