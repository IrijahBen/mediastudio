'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/client';
import { loadFonts } from '@/lib/studio/fonts';
import { download, slug } from '@/lib/studio/export';
import type { ImageValue } from '@/lib/studio/types';
import { createDigitizer, DEFAULT_PAD_MM, type Digitizer } from '@/lib/patcher/digitizer';
import { loadSvg, rasterize, type LoadedSvg } from '@/lib/patcher/svg';
import { DEFAULT_PARAMS, type DigitizeParams, type DigitizeResult } from '@/lib/patcher/types';
import { renderTextured } from '@/lib/patcher/render/textured';
import { renderPlan } from '@/lib/patcher/render/plan';
import { writeDst } from '@/lib/patcher/export/dst';
import { writeExp } from '@/lib/patcher/export/exp';
import { machineStats, machineStitches } from '@/lib/patcher/export/machine';
import { buildPatchSvg } from '@/lib/patcher/patchSvg';
import { composePatch, DEFAULT_DETAILS, newLine, PATCH_FONT_LABEL, type PatchDetails, type PatchFont, type PatchLine, type PatchPlace } from '@/lib/patcher/compose';
import { preparePhoto } from '@/lib/patcher/source';
import { ImagePicker } from './ImagePicker';

const SAMPLES = [
  ['city-police.svg', 'City police shield'], ['state-trooper.svg', 'State trooper seal'], ['k9-unit.svg', 'K-9 unit'], ['harbor-patrol.svg', 'Harbor patrol'],
  ['bc-forest-service.svg', 'Forest Service'], ['bc-forests.svg', 'Forests'], ['bc-forests-wildfire.svg', 'Forests · Wildfire Service'],
  ['bc-long-ministry.svg', 'Long ministry'], ['bc-long-wildfire.svg', 'Long ministry · Wildfire'], ['bc-airtanker-package.svg', 'Airtanker Operations'],
] as const;

const BACKDROPS = [['#e9ecf2', 'Studio'], ['#1d2a44', 'Navy'], ['#1e1f22', 'Black'], ['#b59f78', 'Khaki'], ['#4f5534', 'Olive']] as const;
const PLACES: [PatchPlace, string][] = [['top', 'Top'], ['center', 'Middle'], ['bottom', 'Bottom'], ['arch-top', 'Arch over'], ['arch-bottom', 'Arch under']];

type Source = { kind: 'image' | 'svg' | 'sample'; url: string; name: string; assetId?: string; sample?: string } | null;
type View = 'embroidered' | 'plan' | 'art';

export function Patcher() {
  const router = useRouter();
  const projectParam = useSearchParams().get('project');

  const [source, setSource] = useState<Source>(null);
  const [details, setDetails] = useState<PatchDetails>({ ...DEFAULT_DETAILS, lines: [newLine({ text: 'YOUR TEXT' })] });
  const [params, setParams] = useState<DigitizeParams>({ ...DEFAULT_PARAMS, widthMm: 90, maxColors: 8 });
  const [title, setTitle] = useState('Untitled patch');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [view, setView] = useState<View>('embroidered');
  const [backdrop, setBackdrop] = useState<string>(BACKDROPS[0][0]);
  const [finish, setFinish] = useState<'matte' | 'glossy'>('matte');
  const [result, setResult] = useState<DigitizeResult | null>(null);
  const [art, setArt] = useState<{ svg: string; url: string; loaded: LoadedSvg } | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const canvas = useRef<HTMLCanvasElement>(null);
  const digitizer = useRef<Digitizer | null>(null);
  const job = useRef(0);

  useEffect(() => { digitizer.current = createDigitizer(); return () => digitizer.current?.dispose(); }, []);

  // open a saved project
  useEffect(() => {
    if (!projectParam) return;
    api<any>(`/api/patches/${projectParam}`).then((p) => {
      setProjectId(p.id); setTitle(p.title); setDetails({ ...DEFAULT_DETAILS, ...p.details }); setParams({ ...DEFAULT_PARAMS, ...p.params });
      if (p.source) setSource({ kind: p.source.kind === 'svg' ? 'svg' : 'image', url: p.source.url, name: p.source.originalName, assetId: p.source.id });
      else if (p.sampleFile) setSource({ kind: 'sample', url: `/samples/${p.sampleFile}`, name: p.sampleFile, sample: p.sampleFile });
    }).catch(() => {});
  }, [projectParam]);

  const isVector = source?.kind === 'svg' || source?.kind === 'sample';

  // compose → digitize, debounced
  useEffect(() => {
    const id = ++job.current;
    const timer = setTimeout(async () => {
      if (!digitizer.current) return;
      setBusy('Composing…'); setError('');
      try {
        const fonts = await loadFonts();
        let svgText: string;
        if (isVector && source) {
          const raw = await (await fetch(source.url)).text();
          svgText = details.lines.some((l) => l.text.trim()) ? composePatch({ details, fonts, svgText: raw }).svg : raw;
        } else {
          const image = source ? await preparePhoto(source.url, details.detail) : undefined;
          svgText = composePatch({ details, fonts, image }).svg;
        }
        if (id !== job.current) return;
        const loaded = loadSvg(svgText);
        setBusy('Digitizing…');
        const raster = await rasterize(loaded, params.widthMm, params.pxPerMm, DEFAULT_PAD_MM);
        const res = await digitizer.current.digitizeRaster(raster, params);
        if (id !== job.current) { URL.revokeObjectURL(loaded.url); return; }
        setArt((old) => { if (old) URL.revokeObjectURL(old.url); return { svg: svgText, url: loaded.url, loaded }; });
        setResult(res);
      } catch (e: any) { if (id === job.current) setError(String(e?.message || e)); }
      finally { if (id === job.current) setBusy(''); }
    }, 350);
    return () => clearTimeout(timer);
  }, [source, details, params, isVector]);

  const borderColor = result && params.border !== 'none' ? params.borderColor ?? result.borderColor : null;

  useEffect(() => {
    if (!result || !canvas.current || view === 'art') return;
    const scale = Math.min(12, 2600 / Math.max(result.widthMm, result.heightMm));
    if (view === 'plan') renderPlan(result, { scale: scale * 0.8, colors: result.palette, borderColor, showJumps: true }, canvas.current);
    else renderTextured(result, { scale, lightDeg: 225, colors: result.palette, borderColor, dropShadow: true, finish }, canvas.current);
  }, [result, view, finish, borderColor]);

  const stats = useMemo(() => (result ? machineStats(machineStitches(result)) : null), [result]);
  const setP = (p: Partial<DigitizeParams>) => setParams((o) => ({ ...o, ...p }));
  const setD = (p: Partial<PatchDetails>) => setDetails((o) => ({ ...o, ...p }));
  const setLine = (id: string, p: Partial<PatchLine>) => setD({ lines: details.lines.map((l) => (l.id === id ? { ...l, ...p } : l)) });

  function onSource(v: ImageValue | null, asset?: { id: string; originalName: string; kind: string }) {
    if (!v) { setSource(null); return; }
    const svg = asset?.kind === 'svg' || /\.svg$/i.test(v.src);
    setSource({ kind: svg ? 'svg' : 'image', url: v.src, name: asset?.originalName ?? v.src.split('/').pop() ?? 'image', assetId: asset?.id });
    if (!projectId && title === 'Untitled patch' && asset) setTitle(asset.originalName.replace(/\.[^.]+$/, ''));
  }

  async function save() {
    setSaved('Saving…');
    try {
      const body = JSON.stringify({ title, sourceKind: source?.kind ?? 'image', sourceId: source?.assetId ?? null, sampleFile: source?.sample ?? null, details, params });
      const row = projectId ? await api<{ id: string }>(`/api/patches/${projectId}`, { method: 'PUT', body }) : await api<{ id: string }>('/api/patches', { method: 'POST', body });
      if (!projectId) { setProjectId(row.id); router.replace(`/patcher?project=${row.id}`); }
      setSaved('Saved');
    } catch (e: any) { setSaved(e.message); }
  }

  const base = slug(title);
  const blob = (data: BlobPart, type: string) => new Blob([data], { type });
  function exportAs(kind: 'png' | 'dst' | 'exp' | 'svg') {
    if (!result || !art) return;
    if (kind === 'dst') download(blob(writeDst(result, base.slice(0, 16)), 'application/octet-stream'), `${base}.dst`);
    else if (kind === 'exp') download(blob(writeExp(result), 'application/octet-stream'), `${base}.exp`);
    else if (kind === 'svg') download(blob(buildPatchSvg(art.loaded, params, result, borderColor, DEFAULT_PAD_MM), 'image/svg+xml'), `${base}-patch.svg`);
    else {
      const c = renderTextured(result, { scale: Math.min(24, 5000 / Math.max(result.widthMm, result.heightMm)), lightDeg: 225, colors: result.palette, borderColor, dropShadow: true, finish });
      c.toBlob((b) => b && download(b, `${base}-embroidered.png`), 'image/png');
    }
  }

  const dispW = result ? result.widthMm - 2 * result.padMm : params.widthMm;
  const dispH = result ? result.heightMm - 2 * result.padMm : 0;

  return (
    <div className="patcher">
      <aside className="side">
        <div className="scroll">
          <label className="f"><span>Project name</span><input className="in" value={title} onChange={(e) => setTitle(e.target.value)} /></label>

          <h3>1 · Picture</h3>
          <ImagePicker label={source ? source.name : 'Photo, logo or SVG art'} value={source && source.kind !== 'sample' ? { src: source.url } : null} focus={false}
            accept="image/jpeg,image/png,image/webp,image/svg+xml" onChange={onSource} />
          <label className="f" style={{ marginTop: 10 }}><span>…or start from a sample</span>
            <select className="in" value={source?.sample ?? ''} onChange={(e) => e.target.value ? setSource({ kind: 'sample', url: `/samples/${e.target.value}`, name: e.target.value, sample: e.target.value }) : setSource(null)}>
              <option value="">No picture (lettering on a plain patch)</option>
              {SAMPLES.map(([f, n]) => <option key={f} value={f}>{n}</option>)}
            </select></label>

          {!isVector && (
            <>
              <h3>2 · Patch</h3>
              <div className="row" style={{ marginBottom: 12 }}>
                <label className="grow f" style={{ margin: 0 }}><span>Shape</span>
                  <select className="in" value={details.shape} onChange={(e) => setD({ shape: e.target.value as PatchDetails['shape'] })}>
                    <option value="rounded">Rounded rectangle</option><option value="rect">Rectangle</option><option value="circle">Circle</option><option value="oval">Oval</option><option value="shield">Shield</option>
                  </select></label>
                <label className="grow f" style={{ margin: 0 }}><span>Proportion</span>
                  <select className="in" value={details.aspect} onChange={(e) => setD({ aspect: e.target.value as PatchDetails['aspect'] })}>
                    <option value="square">Square</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option>
                  </select></label>
              </div>
              <div className="row" style={{ marginBottom: 12 }}>
                <label className="row"><input type="color" value={details.background} onChange={(e) => setD({ background: e.target.value })} /> Backing colour</label>
                {source && <label className="row"><select className="in" value={details.fit} onChange={(e) => setD({ fit: e.target.value as 'cover' | 'contain' })}><option value="cover">Fill patch</option><option value="contain">Fit inside</option></select></label>}
              </div>
              {source && (
                <>
                  <label className="f"><span>Simplify picture <em>{['None', 'Light', 'Medium', 'Strong', 'Max'][details.detail]}</em></span>
                    <input type="range" min={0} max={4} step={1} value={details.detail} onChange={(e) => setD({ detail: Number(e.target.value) })} />
                    <p className="help">Thread has few colours. Simplify turns a photo into bold shapes that sew cleanly.</p></label>
                  <label className="f"><span>Crop position ↔ <em>{Math.round(details.fx * 100)}%</em></span><input type="range" min={0} max={1} step={0.01} value={details.fx} onChange={(e) => setD({ fx: Number(e.target.value) })} /></label>
                  <label className="f"><span>Crop position ↕ <em>{Math.round(details.fy * 100)}%</em></span><input type="range" min={0} max={1} step={0.01} value={details.fy} onChange={(e) => setD({ fy: Number(e.target.value) })} /></label>
                </>
              )}
            </>
          )}

          <h3>{isVector ? '2' : '3'} · Lettering to sew on it</h3>
          <div className="lines">
            {details.lines.map((l) => (
              <div className="line" key={l.id}>
                <input className="in" value={l.text} maxLength={40} aria-label="Text" onChange={(e) => setLine(l.id, { text: e.target.value })} />
                <div className="row" style={{ marginTop: 8 }}>
                  <select className="in grow" value={l.place} aria-label="Position" onChange={(e) => setLine(l.id, { place: e.target.value as PatchPlace })}>{PLACES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                  <select className="in grow" value={l.font} aria-label="Font" onChange={(e) => setLine(l.id, { font: e.target.value as PatchFont })}>{(Object.keys(PATCH_FONT_LABEL) as PatchFont[]).map((f) => <option key={f} value={f}>{PATCH_FONT_LABEL[f]}</option>)}</select>
                </div>
                <div className="row" style={{ marginTop: 8 }}>
                  <input type="color" value={l.color} aria-label="Letter colour" onChange={(e) => setLine(l.id, { color: e.target.value })} />
                  <input type="color" value={l.outline} aria-label="Outline colour" onChange={(e) => setLine(l.id, { outline: e.target.value })} />
                  <input type="range" className="grow" min={5} max={26} value={l.size} aria-label="Size" onChange={(e) => setLine(l.id, { size: Number(e.target.value) })} />
                  <button className="btn sm ghost danger" onClick={() => setD({ lines: details.lines.filter((x) => x.id !== l.id) })} aria-label="Remove line">✕</button>
                </div>
              </div>
            ))}
            <button className="btn sm" onClick={() => setD({ lines: [...details.lines, newLine({ place: details.lines.length ? 'top' : 'bottom' })] })} disabled={details.lines.length >= 6}>+ Add lettering</button>
          </div>

          <h3>Embroidery</h3>
          <label className="f"><span>Finished width <em>{params.widthMm} mm</em></span><input type="range" min={30} max={160} value={params.widthMm} onChange={(e) => setP({ widthMm: Number(e.target.value) })} /></label>
          <label className="f"><span>Thread colours <em>up to {params.maxColors}</em></span><input type="range" min={2} max={16} value={params.maxColors} onChange={(e) => setP({ maxColors: Number(e.target.value) })} /></label>
          <div className="row" style={{ marginBottom: 12 }}>
            <label className="grow f" style={{ margin: 0 }}><span>Border</span>
              <select className="in" value={params.border} onChange={(e) => setP({ border: e.target.value as DigitizeParams['border'] })}><option value="merrow">Merrow</option><option value="satin">Satin</option><option value="none">None</option></select></label>
            <label className="row" style={{ marginTop: 20 }}><input type="checkbox" checked={params.raiseText} onChange={(e) => setP({ raiseText: e.target.checked })} /> Raised lettering</label>
          </div>
        </div>
      </aside>

      <section className="stage">
        <div className="stagebar">
          <div className="seg" style={{ minWidth: 300 }} role="tablist">
            {([['embroidered', 'Embroidered'], ['plan', 'Stitch plan'], ['art', 'Artwork']] as [View, string][]).map(([v, n]) => <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}>{n}</button>)}
          </div>
          <div className="chips" aria-label="Fabric">
            {BACKDROPS.map(([c, n]) => <button key={c} className="chip" aria-pressed={backdrop === c} onClick={() => setBackdrop(c)}>{n}</button>)}
          </div>
          <select className="in" style={{ width: 'auto' }} value={finish} onChange={(e) => setFinish(e.target.value as 'matte' | 'glossy')} aria-label="Thread finish"><option value="matte">Matte thread</option><option value="glossy">Glossy rayon</option></select>
          <span className="grow" />
          <button className="btn" onClick={save}>{projectId ? 'Save' : 'Save project'}</button>
        </div>
        <div className="pview" style={{ background: view === 'art' ? undefined : backdrop, position: 'relative' }}>
          {error && <div className="notice" style={{ position: 'absolute', top: 12, left: 12, right: 12, zIndex: 2 }}>{error}</div>}
          {view === 'art' ? (art ? <img src={art.url} alt="Patch artwork" style={{ background: '#fff', maxWidth: 'min(100%, 720px)' }} /> : null) : <canvas ref={canvas} style={{ visibility: result ? 'visible' : 'hidden' }} />}
          {!result && !error && <span className="help">{busy || 'Preparing…'}</span>}
          {busy && result && <div className="busy" role="status">{busy}</div>}
        </div>
        <div className="statusbar">
          {stats && <span>{dispW.toFixed(0)} × {dispH.toFixed(0)} mm · {stats.stitches.toLocaleString()} stitches · {stats.colorChanges + 1} threads</span>}
          {saved && <span>{saved}</span>}
          {result && <span className="thread" style={{ margin: 0 }}>{result.palette.map((c) => <i key={c} style={{ background: c }} title={c} />)}</span>}
          <span className="grow" />
          <button className="btn" disabled={!result} onClick={() => exportAs('png')}>PNG</button>
          <button className="btn" disabled={!result} onClick={() => exportAs('svg')}>SVG</button>
          <button className="btn" disabled={!result} onClick={() => exportAs('exp')}>EXP</button>
          <button className="btn primary" disabled={!result} onClick={() => exportAs('dst')}>DST</button>
        </div>
      </section>
    </div>
  );
}
