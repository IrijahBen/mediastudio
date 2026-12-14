'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/client';
import { loadFonts, type FontSet } from '@/lib/studio/fonts';
import { FORMATS, formatById } from '@/lib/studio/formats';
import { resolveImages } from '@/lib/studio/images';
import { renderDesign } from '@/lib/studio/render';
import { TEMPLATES, defaultValues, templateById } from '@/lib/studio/templates';
import { THEMES, applyOverrides, themeById, type Overrides } from '@/lib/studio/themes';
import { download, exportBlob, exportZip, extOf, slug, type ExportType } from '@/lib/studio/export';
import type { Brand, FieldDef, ImageValue, Values } from '@/lib/studio/types';
import { ImagePicker } from './ImagePicker';

type Tab = 'template' | 'content' | 'look' | 'brand';

interface BrandRow { id: string; name: string; handle: string; url: string; tagline: string; accent: string | null; bg: string | null; isDefault: boolean; logo: { id: string; url: string } | null }
interface DesignRow { id: string; title: string; templateId: string; formatId: string; values: Values; themeId: string; overrides: Overrides | null; brandId: string | null }

const EMPTY_BRAND: Brand = { name: 'Your Brand', handle: '', url: '', tagline: '', logo: null };

export function Studio() {
  const router = useRouter();
  const params = useSearchParams();
  const designParam = params.get('design');

  const [fonts, setFonts] = useState<FontSet | null>(null);
  const [fontError, setFontError] = useState('');
  const [tab, setTab] = useState<Tab>('template');
  const [templateId, setTemplateId] = useState('breaking');
  const [formatId, setFormatId] = useState('portrait');
  const [values, setValues] = useState<Values>(() => defaultValues(templateById('breaking')));
  const [themeId, setThemeId] = useState('auto');
  const [overrides, setOverrides] = useState<Overrides>({});
  const [brand, setBrand] = useState<Brand>(EMPTY_BRAND);
  const [brandId, setBrandId] = useState<string | null>(null);
  const [title, setTitle] = useState('Untitled design');
  const [designId, setDesignId] = useState<string | null>(null);
  const [dbNote, setDbNote] = useState('');
  const [preview, setPreview] = useState<{ url: string; svg: string; warnings: string[] } | null>(null);
  const [busy, setBusy] = useState('');
  const [exportType, setExportType] = useState<ExportType>('png');
  const [scale, setScale] = useState(1);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState('');

  const tpl = templateById(templateId);
  const fmt = formatById(formatId);

  // fonts
  useEffect(() => { loadFonts().then(setFonts).catch((e) => setFontError(e.message)); }, []);

  // brand + saved design
  useEffect(() => {
    (async () => {
      try {
        const brands = await api<BrandRow[]>('/api/brands');
        const b = brands.find((x) => x.isDefault) ?? brands[0];
        if (b) applyBrandRow(b);
      } catch { setDbNote('Database not reachable. You can design and download, but nothing will be saved until Postgres is connected.'); }
      if (designParam) {
        try {
          const d = await api<DesignRow>(`/api/designs/${designParam}`);
          setDesignId(d.id); setTitle(d.title); setTemplateId(d.templateId); setFormatId(d.formatId);
          setValues({ ...defaultValues(templateById(d.templateId)), ...d.values }); setThemeId(d.themeId); setOverrides(d.overrides ?? {});
          setTab('content');
        } catch { /* design not found: stay on a blank one */ }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [designParam]);

  function applyBrandRow(b: BrandRow) {
    setBrandId(b.id);
    setBrand({ name: b.name, handle: b.handle, url: b.url, tagline: b.tagline, logo: b.logo ? { src: b.logo.url } : null });
    setOverrides((o) => ({ ...o, ...(b.accent ? { accent: b.accent } : {}), ...(b.bg ? { bg: b.bg } : {}) }));
  }

  // live preview
  const seq = useRef(0);
  useEffect(() => {
    if (!fonts) return;
    const id = ++seq.current;
    const timer = setTimeout(async () => {
      const images = await resolveImages(templateId, values, brand);
      if (id !== seq.current) return;
      const r = renderDesign({ templateId, formatId, values, themeId, overrides, brand, fonts, images });
      const url = URL.createObjectURL(new Blob([r.svg], { type: 'image/svg+xml' }));
      setPreview((old) => { if (old) URL.revokeObjectURL(old.url); return { url, svg: r.svg, warnings: r.warnings }; });
    }, 120);
    return () => clearTimeout(timer);
  }, [fonts, templateId, formatId, values, themeId, overrides, brand]);

  // template thumbnails (portrait, default copy, current brand colours)
  useEffect(() => {
    if (!fonts) return;
    let dead = false;
    (async () => {
      const out: Record<string, string> = {};
      for (const t of TEMPLATES) {
        const r = renderDesign({ templateId: t.id, formatId: 'portrait', values: defaultValues(t), themeId: 'auto', overrides, brand, fonts, images: {} });
        out[t.id] = URL.createObjectURL(new Blob([r.svg], { type: 'image/svg+xml' }));
        if (dead) return;
      }
      setThumbs((old) => { Object.values(old).forEach(URL.revokeObjectURL); return out; });
    })();
    return () => { dead = true; };
  }, [fonts, overrides, brand]);

  function chooseTemplate(id: string) {
    if (id === templateId) return;
    const prevDefaults = defaultValues(tpl), next = defaultValues(templateById(id));
    // Keep what the user already typed for fields the two templates share.
    for (const k of Object.keys(next)) if (k in values && JSON.stringify(values[k]) !== JSON.stringify(prevDefaults[k]) && values[k] != null) next[k] = values[k];
    setTemplateId(id); setValues(next); setThemeId('auto'); setTab('content');
  }

  const setVal = useCallback((k: string, v: any) => setValues((o) => ({ ...o, [k]: v })), []);

  const theme = useMemo(() => applyOverrides(themeById(themeId === 'auto' ? tpl.themes[0] : themeId), overrides), [themeId, tpl, overrides]);

  async function save() {
    setBusy('Saving…'); setSaved('');
    try {
      const body = JSON.stringify({ title, templateId, formatId, values, themeId, overrides, brandId });
      const d = designId
        ? await api<DesignRow>(`/api/designs/${designId}`, { method: 'PUT', body })
        : await api<DesignRow>('/api/designs', { method: 'POST', body });
      if (!designId) { setDesignId(d.id); router.replace(`/studio?design=${d.id}`); }
      setSaved('Saved');
    } catch (e: any) { setSaved(e.message); }
    finally { setBusy(''); }
  }

  async function renderFormat(formatKey: string) {
    const images = await resolveImages(templateId, values, brand);
    return renderDesign({ templateId, formatId: formatKey, values, themeId, overrides, brand, fonts: fonts!, images });
  }

  async function exportCurrent() {
    if (!fonts) return;
    setBusy('Exporting…');
    try {
      const r = await renderFormat(formatId);
      download(await exportBlob(r.svg, r.width, r.height, exportType, scale), `${slug(title)}-${formatId}.${extOf(exportType)}`);
    } catch (e: any) { setSaved(e.message); }
    finally { setBusy(''); }
  }

  async function exportAll() {
    if (!fonts) return;
    setBusy('Building ZIP…');
    try {
      const files = [];
      for (const f of FORMATS) { const r = await renderFormat(f.id); files.push({ name: `${slug(title)}-${f.id}-${f.w}x${f.h}`, svg: r.svg, w: r.width, h: r.height }); }
      download(await exportZip(files, exportType, scale), `${slug(title)}-all-sizes.zip`);
    } catch (e: any) { setSaved(e.message); }
    finally { setBusy(''); }
  }

  function newDesign() {
    setDesignId(null); setTitle('Untitled design'); setValues(defaultValues(tpl)); setSaved('');
    router.replace('/studio');
  }

  return (
    <div className="studio">
      <aside className="side">
        <div className="tabs">
          <div className="seg" role="tablist">
            {(['template', 'content', 'look', 'brand'] as Tab[]).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
            ))}
          </div>
        </div>
        <div className="scroll">
          {fontError && <div className="notice">{fontError}</div>}
          {dbNote && <div className="notice info">{dbNote}</div>}

          {tab === 'template' && (
            <>
              {(['News', 'Events', 'Marketing', 'Social'] as const).map((cat) => {
                const list = TEMPLATES.filter((t) => t.category === cat);
                if (!list.length) return null;
                return (
                  <div key={cat}>
                    <h3>{cat}</h3>
                    <div className="tpl-grid">
                      {list.map((t) => (
                        <button key={t.id} className="tpl" aria-pressed={t.id === templateId} onClick={() => chooseTemplate(t.id)} title={t.description}>
                          {thumbs[t.id] ? <img className="thumb" src={thumbs[t.id]} alt="" /> : <span className="thumb" />}
                          <b>{t.name}</b>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {tab === 'content' && (
            <>
              <label className="f"><span>Design name</span><input className="in" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
              <p className="help" style={{ marginTop: -6, marginBottom: 14 }}>{tpl.name}: {tpl.description}</p>
              {tpl.fields.filter((f) => !f.showIf || values[f.showIf.key] === f.showIf.is).map((f) => (
                <Field key={f.key} def={f} value={values[f.key]} onChange={(v) => setVal(f.key, v)} />
              ))}
            </>
          )}

          {tab === 'look' && (
            <>
              <h3>Colour theme</h3>
              <div className="swatches">
                {[{ id: 'auto', name: 'Template default' }, ...THEMES].map((t) => {
                  const th = t.id === 'auto' ? themeById(tpl.themes[0]) : (t as typeof THEMES[number]);
                  return (
                    <button key={t.id} className="sw" title={t.name} aria-label={t.name} aria-pressed={themeId === t.id} onClick={() => setThemeId(t.id)}>
                      <i style={{ background: th.bg }} /><i style={{ background: th.accent }} />
                    </button>
                  );
                })}
              </div>
              <h3>Custom colours</h3>
              <div className="row" style={{ marginBottom: 8 }}>
                <label className="row"><input type="color" value={overrides.bg ?? theme.bg} onChange={(e) => setOverrides({ ...overrides, bg: e.target.value })} /> Background</label>
                <label className="row"><input type="color" value={overrides.accent ?? theme.accent} onChange={(e) => setOverrides({ ...overrides, accent: e.target.value })} /> Accent</label>
              </div>
              {(overrides.bg || overrides.accent) && <button className="btn sm ghost" onClick={() => setOverrides({})}>Reset colours</button>}
              <p className="help">Brand colours saved in the Brand tab apply to every design automatically.</p>
            </>
          )}

          {tab === 'brand' && <BrandPanel brand={brand} brandId={brandId} overrides={overrides} onBrand={setBrand} onId={setBrandId} onOverrides={setOverrides} onNote={setDbNote} />}
        </div>
      </aside>

      <section className="stage">
        <div className="stagebar">
          <div className="chips" role="group" aria-label="Size">
            {FORMATS.map((f) => (
              <button key={f.id} className="chip" aria-pressed={f.id === formatId} onClick={() => setFormatId(f.id)} title={`${f.w} × ${f.h} — ${f.where}`}>{f.label}</button>
            ))}
          </div>
          <span className="grow" />
          <button className="btn" onClick={newDesign}>New</button>
          <button className="btn" onClick={save} disabled={!!busy}>{designId ? 'Save' : 'Save design'}</button>
        </div>
        <div className="canvas">
          {preview ? <div className="frame"><img src={preview.url} alt={`${tpl.name} preview, ${fmt.w} by ${fmt.h}`} /></div> : <span className="help">{fonts ? 'Rendering…' : 'Loading fonts…'}</span>}
        </div>
        <div className="statusbar">
          <span>{fmt.w} × {fmt.h}px · {fmt.where}</span>
          {preview?.warnings.map((w) => <span key={w} style={{ color: 'var(--warn)' }}>⚠ {w}</span>)}
          {saved && <span>{saved}</span>}
          <span className="grow" />
          <select className="in" style={{ width: 'auto', padding: '4px 8px' }} value={exportType} onChange={(e) => setExportType(e.target.value as ExportType)} aria-label="File type">
            <option value="png">PNG</option><option value="jpeg">JPG</option><option value="svg">SVG</option>
          </select>
          <select className="in" style={{ width: 'auto', padding: '4px 8px' }} value={scale} onChange={(e) => setScale(Number(e.target.value))} aria-label="Scale" disabled={exportType === 'svg'}>
            <option value={1}>1×</option><option value={2}>2×</option>
          </select>
          <button className="btn primary" onClick={exportCurrent} disabled={!preview || !!busy}>{busy || 'Download'}</button>
          <button className="btn" onClick={exportAll} disabled={!preview || !!busy}>All sizes (ZIP)</button>
        </div>
      </section>
    </div>
  );
}

function Field({ def, value, onChange }: { def: FieldDef; value: any; onChange: (v: any) => void }) {
  if (def.type === 'image') return <div style={{ marginBottom: 14 }}><ImagePicker label={def.label} value={value as ImageValue | null} onChange={onChange} /></div>;
  if (def.type === 'toggle') return <label className="row" style={{ marginBottom: 14 }}><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {def.label}</label>;
  if (def.type === 'select') return (
    <label className="f"><span>{def.label}</span>
      <select className="in" value={value ?? def.default ?? ''} onChange={(e) => onChange(e.target.value)}>{def.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
    </label>
  );
  const len = String(value ?? '').length;
  return (
    <label className="f"><span>{def.label}{def.max ? <em>{len}/{def.max}</em> : null}</span>
      {def.type === 'textarea'
        ? <textarea className="in" value={value ?? ''} maxLength={def.max} onChange={(e) => onChange(e.target.value)} />
        : <input className="in" value={value ?? ''} maxLength={def.max} onChange={(e) => onChange(e.target.value)} />}
      {def.help && <p className="help">{def.help}</p>}
    </label>
  );
}

function BrandPanel({ brand, brandId, overrides, onBrand, onId, onOverrides, onNote }: {
  brand: Brand; brandId: string | null; overrides: Overrides;
  onBrand: (b: Brand) => void; onId: (id: string | null) => void; onOverrides: (o: Overrides) => void; onNote: (s: string) => void;
}) {
  const [msg, setMsg] = useState('');
  const [logoAssetId, setLogoAssetId] = useState<string | null>(null);
  const set = (p: Partial<Brand>) => onBrand({ ...brand, ...p });

  async function save() {
    setMsg('Saving…');
    try {
      const assets = brand.logo ? await api<{ id: string; url: string }[]>('/api/assets') : [];
      const logoId = logoAssetId ?? assets.find((a) => a.url === brand.logo?.src)?.id ?? null;
      const body = JSON.stringify({ name: brand.name, handle: brand.handle, url: brand.url, tagline: brand.tagline, logoId, accent: overrides.accent, bg: overrides.bg, isDefault: true });
      const row = brandId ? await api<BrandRow>(`/api/brands/${brandId}`, { method: 'PUT', body }) : await api<BrandRow>('/api/brands', { method: 'POST', body });
      onId(row.id); setMsg('Brand saved. It will load automatically next time.');
    } catch (e: any) { setMsg(e.message); onNote('Database not reachable. Brand settings were not saved.'); }
  }

  return (
    <>
      <p className="help" style={{ marginTop: 0 }}>Used by every template: logo, website and handle appear automatically.</p>
      <label className="f"><span>Brand name</span><input className="in" value={brand.name} onChange={(e) => set({ name: e.target.value })} /></label>
      <label className="f"><span>Website</span><input className="in" value={brand.url} placeholder="www.yourbrand.com" onChange={(e) => set({ url: e.target.value })} /></label>
      <label className="f"><span>Handle</span><input className="in" value={brand.handle} placeholder="@yourbrand" onChange={(e) => set({ handle: e.target.value })} /></label>
      <div style={{ marginBottom: 14 }}>
        <ImagePicker label="Logo (PNG with transparency works best)" value={brand.logo} focus={false} onChange={(v) => { setLogoAssetId(null); set({ logo: v }); }} />
      </div>
      <div className="row" style={{ marginBottom: 14 }}>
        <label className="row"><input type="color" value={overrides.bg ?? '#0a0a0b'} onChange={(e) => onOverrides({ ...overrides, bg: e.target.value })} /> Brand background</label>
        <label className="row"><input type="color" value={overrides.accent ?? '#ff6a1a'} onChange={(e) => onOverrides({ ...overrides, accent: e.target.value })} /> Brand accent</label>
      </div>
      <button className="btn primary" onClick={save}>Save brand</button>
      {msg && <p className="help">{msg}</p>}
    </>
  );
}
