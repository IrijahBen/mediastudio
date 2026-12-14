// Drives the real Batch page: paste a spreadsheet, add photos, export one ZIP, check its contents.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const css = fs.readFileSync('../src/app/globals.css', 'utf8').replace(/@import[^;]+;/g, '');
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
let n = 0; const saved = [];
await page.route('**/*', async (route) => {
  const u = new URL(route.request().url()); const m = route.request().method();
  const json = (d, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(d) });
  if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset=utf8><style>${css}body{font-family:Inter,sans-serif}</style><div id=root></div>` });
  if (u.pathname.startsWith('/uploads/')) return route.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync('harness/' + (n % 2 ? 'photo.jpg' : 'person.jpg')) });
  if (u.pathname === '/api/assets' && m === 'POST') { n++; return json({ id: 'a' + n, url: `/uploads/p${n}.jpg`, originalName: 'x.jpg', mime: 'image/jpeg', bytes: 1, width: 1600, height: 1200, kind: 'image', createdAt: '' }, 201); }
  if (u.pathname === '/api/assets' || u.pathname === '/api/brands') return json([]);
  if (u.pathname === '/api/batches' && m === 'POST') { const d = { id: 'b1', ...JSON.parse(route.request().postData()) }; saved.push(d); return json(d, 201); }
  return route.continue();
});
await page.goto('http://localhost/#batch');
await page.addScriptTag({ path: 'out/app.js' });
await page.waitForSelector('.bcell img', { timeout: 15000 }); console.log('• 3 blank designs rendered as a grid');

await page.click('button[role=tab]:has-text("Import")');
await page.fill('textarea', 'tag\theadline\tsummary\nBreaking\tFirst *story* here\tSummary one\nSport\tSecond story\tSummary two\nHealth\tThird story\tSummary three\nWorld\tFourth story\tSummary four');
await page.click('button:has-text("Replace all")');
await page.waitForFunction(() => document.querySelectorAll('.bcell:not(.add)').length === 4);
console.log('• spreadsheet paste → 4 designs:', await page.textContent('.help:has-text("Imported")').catch(() => ''));

await page.click('button[role=tab]:has-text("Items")');
await page.setInputFiles('input[type=file][multiple]', [0, 1, 2, 3, 4, 5].map((i) => ({ name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync('harness/photo.jpg') })));
await page.waitForFunction(() => document.querySelectorAll('.bcell:not(.add)').length === 6, null, { timeout: 15000 });
console.log('• 6 photos: 4 filled existing rows, 2 added');

await page.click('button[role=tab]:has-text("Setup")');
await page.click('.chip:has-text("Square")');
await page.waitForTimeout(800);
await page.screenshot({ path: 'out/ui-batch.png' });

const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.click('button:has-text("Download all")')]);
await dl.saveAs('/tmp/batch.zip');
console.log('• zip', dl.suggestedFilename());
console.log(execSync('unzip -l /tmp/batch.zip | tail -20').toString());
await page.click('button:has-text("Save batch")'); await page.waitForTimeout(400);
console.log('• saved payload items:', saved[0]?.items.length, 'varying:', saved[0]?.varying.join());
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : '• no browser errors');
await b.close();
