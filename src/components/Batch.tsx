'use client';
import JSZip from 'jszip';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, uploadFile } from '@/lib/client';
import { loadFonts, type FontSet } from '@/lib/studio/fonts';
import { FORMATS } from '@/lib/studio/formats';
import { resolveImages } from '@/lib/studio/images';
import { renderDesign } from '@/lib/studio/render';
import { TEMPLATES, defaultValues, templateById } from '@/lib/studio/templates';
import { THEMES, themeById, type Overrides } from '@/lib/studio/themes';
import { MAX_BATCH, defaultVarying, itemName, itemsFromTable, parseTable, resolveItem, sampleCsv } from '@/lib/studio/batch';
import { download, exportBlob, extOf, slug, type ExportType } from '@/lib/studio/export';
import type { Brand, FieldDef, ImageValue, Values } from '@/lib/studio/types';
import { ImagePicker } from './ImagePicker';

interface BrandRow { id: string; name: string; handle: string; url: string; tagline: string; accent: string | null; bg: string | null; isDefault: boolean; logo: { id: string; url: string } | null }
interface BatchRow { id: string; title: string; templateId: string; formatIds: string[]; themeId: string; overrides: Overrides | null; brandId: string | null; shared: Values; varying: string[]; items: Values[] }

const EMPTY_BRAND: Brand = { name: 'Your Brand', handle: '', url: '', tagline: '', logo: null };
const tick = () => new Promise<void>((r) => setTimeout(r, 0));

export function Batch() {
  const router = useRouter();
  const params = useSearchParams();
  const batchParam = params.get('batch');

  const [fonts, setFonts] = useState<FontSet | null>(null);
  const [fontError, setFontError] = useState('');
  const [tab, setTab] = useState<'setup' | 'items' | 'import'>('setup');
  const [title, setTitle] = useState('My batch');
  const [batchId, setBatchId] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState('newsmedia');
  const [formatIds, setFormatIds] = useState<string[]>(['portrait']);
  const [previewFormat, setPreviewFormat] = useState('portrait');
  const [themeId, setThemeId] = useState('auto');
  const [overrides, setOverrides] = useState<Overrides>({});
  const [brand, setBrand] = useState<Brand>(EMPTY_BRAND);
  const [brandId, setBrandId] = useState<string | null>(null);
  const [shared, setShared] = useState<Values>(() => defaultValues(templateById('newsmedia')));
  const [varying, setVarying] = useState<string[]>(() => defaultVarying(templateById('newsmedia')));
  const [items, setItems] = useState<Values[]>(() => [{}, {}, {}]);
  const [sel, setSel] = useState(0);
  const [exportType, setExportType] = useState<ExportType>('png');
  const [scale, setScale] = useState(1);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [paste, setPaste] = useState('');
  const [importNote, setImportNote] = useState('');
  const cache = useRef(new Map<string, string>());
  const photoInput = useRef<HTMLInputElement>(null);
  const csvInput = useRef<HTMLInputElement>(null);

  const tpl = templateById(templateId);
  const imageField = tpl.fields.find((f) => f.type === 'image' && varying.includes(f.key)) ?? tpl.fields.find((f) => f.type === 'image');

  useEffect(() => { loadFonts().then(setFonts).catch((e) => setFontError(e.message)); }, []);

  useEffect(() => {
    (async () => {
      try {
        const brands = await api<BrandRow[]>('/api/brands');
        const b = brands.find((x) => x.isDefault) ?? brands[0];
        if (b) {
          setBrandId(b.id);
          setBrand({ name: b.name, handle: b.handle, url: b.url, tagline: b.tagline, logo: b.logo ? { src: b.logo.url } : null });
          setOverrides((o) => ({ ...o, ...(b.accent ? { accent: b.accent } : {}), ...(b.bg ? { bg: b.bg } : {}) }));
        }
      } catch { /* studio still works without the database */ }
      if (batchParam) {
        try {
          const d = await api<BatchRow>(`/api/batches/${batchParam}`);
          setBatchId(d.id); setTitle(d.title); setTemplateId(d.templateId); setFormatIds(d.formatIds); setPreviewFormat(d.formatIds[0] ?? 'portrait');
          setThemeId(d.themeId); if (d.overrides) setOverrides(d.overrides);
          setShared(d.shared); setVarying(d.varying); setItems(d.items.length ? d.items : [{}]); setTab('items');
        } catch { setMsg('That batch could not be loaded.'); }
      }
    })();
  }, [batchParam]);

  const resolved = useMemo(() => items.map((it) => resolveItem(tpl, shared, it, varying)), [items, tpl, shared, varying]);

  // live thumbnails; unchanged items are reused from the cache
  useEffect(() => {
    if (!fonts) return;
    let dead = false;
    const timer = setTimeout(async () => {
      const next: Record<number, string> = {};
      for (let i = 0; i < resolved.length; i++) {
        const key = JSON.stringify([templateId, previewFormat, resolved[i], themeId, overrides, brand]);
        let url = cache.current.get(key);
        if (!url) {
          const images = await resolveImages(templateId, resolved[i], brand);
          if (dead) return;
          const r = renderDesign({ templateId, formatId: previewFormat, values: resolved[i], themeId, overrides, brand, fonts, images });
          url = URL.createObjectURL(new Blob([r.svg], { type: 'image/svg+xml' }));
          cache.current.set(key, url);
          if (cache.current.size > 400) { const first = cache.current.keys().next().value!; URL.revokeObjectURL(cache.current.get(first)!); cache.current.delete(first); }
        }
        next[i] = url;
        if (i % 6 === 5) { setThumbs({ ...next }); await tick(); }
      }
      if (!dead) setThumbs(next);
    }, 150);
    return () => { dead = true; clearTimeout(timer); };
  }, [fonts, resolved, templateId, previewFormat, themeId, overrides, brand]);

  function chooseTemplate(id: string) {
    const t = templateById(id);
    setTemplateId(id); setShared(defaultValues(t)); setVarying(defaultVarying(t)); setThemeId('auto');
    setItems((old) => old.map(() => ({})));
  }

  function toggleVarying(key: string) {
    setVarying((v) => (v.includes(key) ? v.filter((k) => k !== key) : [...v, key]));
  }

  const setItemVal = (i: number, key: string, val: any) => setItems((arr) => arr.map((it, j) => (j === i ? { ...it, [key]: val } : it)));
  const setSharedVal = (key: string, val: any) => setShared((s) => ({ ...s, [key]: val }));

  function addItem() { if (items.length >= MAX_BATCH) return; setItems((a) => [...a, {}]); setSel(items.length); setTab('items'); }
  function dupItem(i: number) { if (items.length >= MAX_BATCH) return; setItems((a) => [...a.slice(0, i + 1), { ...a[i] }, ...a.slice(i + 1)]); setSel(i + 1); }
  function delItem(i: number) {
    if (items.length <= 1) { setItems([{}]); setSel(0); return; }
    setItems((a) => a.filter((_, j) => j !== i)); setSel((s) => Math.max(0, Math.min(s, items.length - 2)));
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length || !imageField) return;
    setBusy(`Uploading 0/${files.length}…`); setMsg('');
    const made: Values[] = [];
    let failed = 0;
    for (let i = 0; i < files.length; i++) {
      try {
        const a = await uploadFile(files[i]);
        made.push({ [imageField.key]: { src: a.url, fx: 0.5, fy: 0.5 } as ImageValue });
      } catch { failed++; }
      setBusy(`Uploading ${i + 1}/${files.length}…`);
    }
    // fill empty items first, then append
    setItems((old) => {
      const arr = [...old]; const rest = [...made];
      for (let i = 0; i < arr.length && rest.length; i++) if (!arr[i][imageField.key]) arr[i] = { ...arr[i], ...rest.shift()! };
      return [...arr, ...rest].slice(0, MAX_BATCH);
    });
    if (!varying.includes(imageField.key)) setVarying((v) => [...v, imageField.key]);
    setBusy(''); setMsg(failed ? `${failed} photo(s) could not be uploaded.` : `${made.length} photo(s) added.`);
    if (photoInput.current) photoInput.current.value = '';
  }

  function importText(text: string, replace: boolean) {
    const { items: rows, matched, ignored } = itemsFromTable(tpl, parseTable(text));
    if (!rows.length) { setImportNote('Nothing to import. The first row must be column names, followed by one row per design.'); return; }
    setVarying((v) => [...new Set([...v, ...matched])]);
    setItems((old) => {
      if (replace) return rows;
      const hasContent = (it: Values) => Object.keys(it).length > 0;
      return [...old.filter(hasContent), ...rows].slice(0, MAX_BATCH);
    });
    setSel(0); setTab('items');
    setImportNote(`Imported ${rows.length} row(s). Columns used: ${matched.join(', ') || 'none'}.${ignored.length ? ` Ignored: ${ignored.join(', ')}.` : ''}`);
  }

  async function renderOne(i: number, formatId: string) {
    const images = await resolveImages(templateId, resolved[i], brand);
    return renderDesign({ templateId, formatId, values: resolved[i], themeId, overrides, brand, fonts: fonts!, images });
  }

  async function exportAll() {
    if (!fonts || !formatIds.length) return;
    const total = items.length * formatIds.length;
    let done = 0;
    setMsg('');
    try {
      const zip = new JSZip();
      const root = slug(title);
      const warn: string[] = [];
      for (let i = 0; i < items.length; i++) {
        const base = itemName(tpl, resolved[i], i, slug);
        for (const fid of formatIds) {
          setBusy(`Rendering ${++done}/${total}…`);
          const r = await renderOne(i, fid);
          if (r.warnings.length) warn.push(`#${i + 1} ${fid}: ${r.warnings[0]}`);
          const blob = await exportBlob(r.svg, r.width, r.height, exportType, scale);
          zip.file(`${formatIds.length > 1 ? `${fid}/` : ''}${base}.${extOf(exportType)}`, blob);
          await tick();
        }
      }
      setBusy('Zipping…');
      const out = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      download(out, `${root}.zip`);
      setMsg(`Downloaded ${total} file(s) in one ZIP.${warn.length ? ` Notes: ${warn.slice(0, 3).join(' · ')}` : ''}`);
    } catch (e: any) { setMsg(e.message || 'Export failed'); }
    finally { setBusy(''); }
  }

  async function save() {
    setBusy('Saving…'); setMsg('');
    try {
      const body = JSON.stringify({ title, templateId, formatIds, themeId, overrides, brandId, shared, varying, items });
      const d = batchId ? await api<BatchRow>(`/api/batches/${batchId}`, { method: 'PUT', body }) : await api<BatchRow>('/api/batches', { method: 'POST', body });
      if (!batchId) { setBatchId(d.id); router.replace(`/batch?batch=${d.id}`); }
      setMsg('Batch saved to the library.');
    } catch (e: any) { setMsg(e.message); } finally { setBusy(''); }
  }

  const fieldsFor = (list: FieldDef[]) => list.filter((f) => !f.showIf || (resolved[sel] ?? shared)[f.showIf.key] === f.showIf.is);
  const current = resolved[sel] ?? shared;
  const total = items.length * formatIds.length;

  return (
    <div className="studio">
      <aside className="side">
        <div className="tabs">
          <div className="seg" role="tablist">
            {([['setup', 'Setup'], ['items', `Items (${items.length})`], ['import', 'Import']] as const).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="scroll">
          {fontError && <div className="notice">{fontError}</div>}

          {tab === 'setup' && (
            <>
              <label className="f"><span>Batch name</span><input className="in" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
              <label className="f"><span>Design type</span>
                <select className="in" value={templateId} onChange={(e) => chooseTemplate(e.target.value)}>
                  {(['News', 'Events', 'Marketing', 'Social'] as const).map((cat) => (
                    <optgroup key={cat} label={cat}>{TEMPLATES.filter((t) => t.category === cat).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>
                  ))}
                </select>
                <p className="help">{tpl.description} Every item in the batch uses this type.</p>
              </label>
              <h3>Sizes to export</h3>
              <div className="chips" style={{ marginBottom: 12 }}>
                {FORMATS.map((f) => (
                  <button key={f.id} className="chip" aria-pressed={formatIds.includes(f.id)} title={`${f.w} × ${f.h}`}
                    onClick={() => setFormatIds((cur) => { const n = cur.includes(f.id) ? cur.filter((x) => x !== f.id) : [...cur, f.id]; return n.length ? n : cur; })}>{f.label}</button>
                ))}
              </div>
              <h3>Colour theme</h3>
              <div className="swatches">
                {[{ id: 'auto', name: 'Template default' }, ...THEMES].map((t) => {
                  const th = t.id === 'auto' ? themeById(tpl.themes[0]) : (t as typeof THEMES[number]);
                  return <button key={t.id} className="sw" title={t.name} aria-label={t.name} aria-pressed={themeId === t.id} onClick={() => setThemeId(t.id)}><i style={{ background: th.bg }} /><i style={{ background: th.accent }} /></button>;
                })}
              </div>
              <h3>Same on every design</h3>
              <p className="help" style={{ marginTop: 0 }}>Tick “Differs” for the fields that change from one design to the next. The rest are filled in once, here.</p>
              {tpl.fields.map((f) => {
                const vary = varying.includes(f.key);
                return (
                  <div key={f.key} style={{ marginBottom: 6, borderBottom: '1px solid var(--line)', paddingBottom: 10 }}>
                    <label className="row" style={{ justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                      <b style={{ fontWeight: 500 }}>{f.label}</b>
                      <span className="row" style={{ gap: 6 }}><input type="checkbox" checked={vary} onChange={() => toggleVarying(f.key)} /> Differs</span>
                    </label>
                    {!vary && <Field def={f} value={shared[f.key]} onChange={(v) => setSharedVal(f.key, v)} compact />}
                    {vary && <p className="help" style={{ margin: 0 }}>Set per design in the Items tab.</p>}
                  </div>
                );
              })}
            </>
          )}

          {tab === 'items' && (
            <>
              <div className="row" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
                <button className="btn sm" onClick={addItem}>+ Add design</button>
                <button className="btn sm" disabled={!imageField || !!busy} onClick={() => photoInput.current?.click()} title={imageField ? `Each photo fills “${imageField.label}” on its own design` : 'This type has no photo'}>Add many photos…</button>
                <input ref={photoInput} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => addPhotos(e.target.files)} />
              </div>
              <h3>Design {sel + 1} of {items.length}</h3>
              {varying.length === 0 && <p className="help">No field is set to “Differs”. Switch some on in Setup.</p>}
              {fieldsFor(tpl.fields.filter((f) => varying.includes(f.key))).map((f) => (
                <Field key={`${sel}-${f.key}`} def={f} value={current[f.key]} onChange={(v) => setItemVal(sel, f.key, v)} />
              ))}
              <div className="row" style={{ marginTop: 6 }}>
                <button className="btn sm" onClick={() => dupItem(sel)}>Duplicate</button>
                <button className="btn sm danger" onClick={() => delItem(sel)}>Remove</button>
              </div>
            </>
          )}

          {tab === 'import' && (
            <>
              <p className="help" style={{ marginTop: 0 }}>Make a hundred designs from a spreadsheet. Copy the cells from Excel or Google Sheets (with the column names in the first row) and paste them here, or open a CSV file. Column names match the field name or its label.</p>
              <div className="row" style={{ flexWrap: 'wrap', marginBottom: 10 }}>
                <button className="btn sm" onClick={() => csvInput.current?.click()}>Open CSV…</button>
                <button className="btn sm ghost" onClick={() => download(new Blob([sampleCsv(tpl)], { type: 'text/csv' }), `${tpl.id}-sample.csv`)}>Download a sample CSV</button>
                <input ref={csvInput} type="file" hidden accept=".csv,.tsv,.txt,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPaste(await f.text()); e.target.value = ''; }} />
              </div>
              <textarea className="in" style={{ minHeight: 160, fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={`${tpl.fields.filter((f) => f.type !== 'image').slice(0, 3).map((f) => f.key).join('\t')}\n…`} />
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn primary sm" disabled={!paste.trim()} onClick={() => importText(paste, false)}>Add as designs</button>
                <button className="btn sm" disabled={!paste.trim()} onClick={() => importText(paste, true)}>Replace all</button>
              </div>
              {importNote && <p className="help">{importNote}</p>}
              <p className="help">Use <code>\n</code> inside a cell for a line break. Pictures are added with “Add many photos” in the Items tab. Up to {MAX_BATCH} designs per batch.</p>
            </>
          )}
        </div>
      </aside>

      <section className="stage">
        <div className="stagebar">
          <div className="chips" role="group" aria-label="Preview size">
            {FORMATS.filter((f) => formatIds.includes(f.id)).map((f) => (
              <button key={f.id} className="chip" aria-pressed={f.id === previewFormat} onClick={() => setPreviewFormat(f.id)}>{f.label}</button>
            ))}
          </div>
          <span className="grow" />
          <button className="btn" onClick={save} disabled={!!busy}>{batchId ? 'Save' : 'Save batch'}</button>
        </div>
        <div className="canvas" style={{ alignItems: 'start', overflow: 'auto' }}>
          <div className="bgrid">
            {resolved.map((_, i) => (
              <button key={i} className="bcell" aria-pressed={i === sel} onClick={() => { setSel(i); setTab('items'); }} title={`Design ${i + 1}`}>
                {thumbs[i] ? <img src={thumbs[i]} alt={`Design ${i + 1}`} /> : <span className="help">{fonts ? 'Rendering…' : 'Loading fonts…'}</span>}
                <i>{i + 1}</i>
              </button>
            ))}
            <button className="bcell add" onClick={addItem} aria-label="Add design">+</button>
          </div>
        </div>
        <div className="statusbar">
          <span>{items.length} design{items.length === 1 ? '' : 's'} × {formatIds.length} size{formatIds.length === 1 ? '' : 's'} = {total} file{total === 1 ? '' : 's'}</span>
          {msg && <span>{msg}</span>}
          <span className="grow" />
          <select className="in" style={{ width: 'auto', padding: '4px 8px' }} value={exportType} onChange={(e) => setExportType(e.target.value as ExportType)} aria-label="File type">
            <option value="png">PNG</option><option value="jpeg">JPG</option><option value="svg">SVG</option>
          </select>
          <select className="in" style={{ width: 'auto', padding: '4px 8px' }} value={scale} onChange={(e) => setScale(Number(e.target.value))} aria-label="Scale" disabled={exportType === 'svg'}>
            <option value={1}>1×</option><option value={2}>2×</option>
          </select>
          <button className="btn primary" onClick={exportAll} disabled={!fonts || !!busy}>{busy || `Download all (${total}) as ZIP`}</button>
        </div>
      </section>
    </div>
  );
}

function Field({ def, value, onChange, compact }: { def: FieldDef; value: any; onChange: (v: any) => void; compact?: boolean }) {
  const mb = compact ? 4 : 14;
  if (def.type === 'image') return <div style={{ marginBottom: mb }}><ImagePicker label={def.label} value={value as ImageValue | null} onChange={onChange} focus={!compact} /></div>;
  if (def.type === 'toggle') return <label className="row" style={{ marginBottom: mb }}><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {def.label}</label>;
  if (def.type === 'select') return (
    <select className="in" style={{ marginBottom: mb }} aria-label={def.label} value={value ?? def.default ?? ''} onChange={(e) => onChange(e.target.value)}>{def.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
  );
  const common = { className: 'in', value: value ?? '', maxLength: def.max, 'aria-label': def.label, onChange: (e: any) => onChange(e.target.value) };
  return (
    <label className="f" style={{ marginBottom: mb }}>
      {!compact && <span>{def.label}{def.max ? <em>{String(value ?? '').length}/{def.max}</em> : null}</span>}
      {def.type === 'textarea' ? <textarea {...common} /> : <input {...common} />}
      {def.help && !compact && <p className="help">{def.help}</p>}
    </label>
  );
}
