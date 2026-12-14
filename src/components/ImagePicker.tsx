'use client';
import { useEffect, useRef, useState } from 'react';
import { api, uploadFile, type AssetRow } from '@/lib/client';
import type { ImageValue } from '@/lib/studio/types';

interface Props {
  label: string;
  value: ImageValue | null | undefined;
  onChange: (v: ImageValue | null, asset?: AssetRow) => void;
  /** Show the crop focus sliders. */
  focus?: boolean;
  accept?: string;
}

export function ImagePicker({ label, value, onChange, focus = true, accept = 'image/jpeg,image/png,image/webp,image/gif,image/svg+xml' }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [assets, setAssets] = useState<AssetRow[] | null>(null);

  useEffect(() => {
    if (open && !assets) api<AssetRow[]>('/api/assets').then(setAssets).catch((e) => { setAssets([]); setError(e.message); });
  }, [open, assets]);

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const a = await uploadFile(file);
      setAssets((prev) => (prev ? [a, ...prev] : prev));
      onChange({ src: a.url, fx: 0.5, fy: 0.5 }, a);
      setOpen(false);
    } catch (e: any) { setError(e.message || 'Upload failed'); }
    finally { setBusy(false); if (input.current) input.current.value = ''; }
  }

  return (
    <div className="imgpick">
      <div className="head">
        <div className="pv" style={value ? { backgroundImage: `url(${value.src})` } : undefined} aria-hidden />
        <div className="grow">
          <div style={{ fontWeight: 500, fontSize: 13 }}>{label}</div>
          <div className="row" style={{ marginTop: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}</button>
            <button type="button" className="btn sm ghost" onClick={() => setOpen((o) => !o)}>Library</button>
            {value && <button type="button" className="btn sm ghost danger" onClick={() => onChange(null)}>Remove</button>}
          </div>
        </div>
      </div>
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => pick(e.target.files?.[0])} />
      {error && <p className="help" style={{ color: 'var(--warn)' }}>{error}</p>}
      {open && (
        <div className="lib">
          {assets === null && <span className="help">Loading…</span>}
          {assets?.length === 0 && <span className="help" style={{ gridColumn: '1/-1' }}>No uploads yet.</span>}
          {assets?.filter((a) => a.kind !== 'patch-render').map((a) => (
            <button key={a.id} type="button" title={a.originalName} style={{ backgroundImage: `url(${a.url})` }}
              onClick={() => { onChange({ src: a.url, fx: 0.5, fy: 0.5 }, a); setOpen(false); }} />
          ))}
        </div>
      )}
      {value && focus && (
        <div style={{ marginTop: 10 }}>
          <label className="f" style={{ marginBottom: 6 }}><span>Crop focus ↔ <em>{Math.round((value.fx ?? 0.5) * 100)}%</em></span>
            <input type="range" min={0} max={1} step={0.01} value={value.fx ?? 0.5} onChange={(e) => onChange({ ...value, fx: Number(e.target.value) })} /></label>
          <label className="f" style={{ marginBottom: 0 }}><span>Crop focus ↕ <em>{Math.round((value.fy ?? 0.5) * 100)}%</em></span>
            <input type="range" min={0} max={1} step={0.01} value={value.fy ?? 0.5} onChange={(e) => onChange({ ...value, fy: Number(e.target.value) })} /></label>
        </div>
      )}
    </div>
  );
}
