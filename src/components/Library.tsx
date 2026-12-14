'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, when, type AssetRow } from '@/lib/client';
import { formatById } from '@/lib/studio/formats';
import { templateById } from '@/lib/studio/templates';

interface DesignRow { id: string; title: string; templateId: string; formatId: string; updatedAt: string }
interface BatchRow { id: string; title: string; templateId: string; formatIds: string[]; items: unknown[]; updatedAt: string }
interface PatchRow { id: string; title: string; updatedAt: string; sourceKind: string; source: AssetRow | null; sampleFile: string | null }

export function Library() {
  const [designs, setDesigns] = useState<DesignRow[] | null>(null);
  const [batches, setBatches] = useState<BatchRow[] | null>(null);
  const [patches, setPatches] = useState<PatchRow[] | null>(null);
  const [assets, setAssets] = useState<AssetRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fail = (e: Error) => { setError(e.message); return []; };
    api<DesignRow[]>('/api/designs').catch(fail).then(setDesigns);
    api<BatchRow[]>('/api/batches').catch(fail).then(setBatches);
    api<PatchRow[]>('/api/patches').catch(fail).then(setPatches);
    api<AssetRow[]>('/api/assets').catch(fail).then(setAssets);
  }, []);

  async function remove(kind: 'designs' | 'batches' | 'patches' | 'assets', id: string, label: string) {
    if (!confirm(`Delete "${label}"? This can't be undone.`)) return;
    await api(`/api/${kind}/${id}`, { method: 'DELETE' });
    if (kind === 'designs') setDesigns((x) => x?.filter((d) => d.id !== id) ?? x);
    if (kind === 'batches') setBatches((x) => x?.filter((d) => d.id !== id) ?? x);
    if (kind === 'patches') setPatches((x) => x?.filter((d) => d.id !== id) ?? x);
    if (kind === 'assets') setAssets((x) => x?.filter((d) => d.id !== id) ?? x);
  }

  return (
    <main className="page">
      <h1>Library</h1>
      <p className="lede">Everything you have saved. Uploaded pictures are stored in <code>/public/uploads</code> and reused by both tools.</p>
      {error && <div className="notice">Could not reach the database: {error}</div>}

      <h2 className="sec">Designs</h2>
      {designs && designs.length === 0 && <div className="empty">No saved designs yet. <Link href="/studio" style={{ textDecoration: 'underline' }}>Make one in the studio.</Link></div>}
      <div className="cards">
        {designs?.map((d) => (
          <div className="card" key={d.id}>
            <div className="body">
              <b>{d.title}</b>
              <span className="meta">{templateById(d.templateId).name} · {formatById(d.formatId).label}</span>
              <span className="meta">Updated {when(d.updatedAt)}</span>
            </div>
            <div className="acts">
              <Link className="btn sm primary" href={`/studio?design=${d.id}`}>Open</Link>
              <button className="btn sm danger" onClick={() => remove('designs', d.id, d.title)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="sec">Batches</h2>
      {batches && batches.length === 0 && <div className="empty">No saved batches yet. <Link href="/batch" style={{ textDecoration: 'underline' }}>Make many designs at once.</Link></div>}
      <div className="cards">
        {batches?.map((b) => (
          <div className="card" key={b.id}>
            <div className="body">
              <b>{b.title}</b>
              <span className="meta">{templateById(b.templateId).name} · {b.items.length} design{b.items.length === 1 ? '' : 's'} · {b.formatIds.length} size{b.formatIds.length === 1 ? '' : 's'}</span>
              <span className="meta">Updated {when(b.updatedAt)}</span>
            </div>
            <div className="acts">
              <Link className="btn sm primary" href={`/batch?batch=${b.id}`}>Open</Link>
              <button className="btn sm danger" onClick={() => remove('batches', b.id, b.title)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="sec">Patch projects</h2>
      {patches && patches.length === 0 && <div className="empty">No patch projects yet. <Link href="/patcher" style={{ textDecoration: 'underline' }}>Start one in the patcher.</Link></div>}
      <div className="cards">
        {patches?.map((p) => (
          <div className="card" key={p.id}>
            <div className="pic" style={{ backgroundImage: p.source ? `url(${p.source.url})` : p.sampleFile ? `url(/samples/${p.sampleFile})` : undefined, backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }}>{!p.source && !p.sampleFile && 'Lettering only'}</div>
            <div className="body"><b>{p.title}</b><span className="meta">Updated {when(p.updatedAt)}</span></div>
            <div className="acts">
              <Link className="btn sm primary" href={`/patcher?project=${p.id}`}>Open</Link>
              <button className="btn sm danger" onClick={() => remove('patches', p.id, p.title)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="sec">Images</h2>
      {assets && assets.length === 0 && <div className="empty">No uploads yet. Add pictures from the Content tab in the studio.</div>}
      <div className="cards">
        {assets?.map((a) => (
          <div className="card" key={a.id}>
            <div className="pic" style={{ backgroundImage: `url(${a.url})` }} />
            <div className="body">
              <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.originalName}</b>
              <span className="meta">{a.width && a.height ? `${a.width} × ${a.height} · ` : ''}{(a.bytes / 1024).toFixed(0)} KB</span>
              <span className="meta" style={{ wordBreak: 'break-all' }}>{a.url}</span>
            </div>
            <div className="acts"><button className="btn sm danger" onClick={() => remove('assets', a.id, a.originalName)}>Delete</button></div>
          </div>
        ))}
      </div>
    </main>
  );
}
