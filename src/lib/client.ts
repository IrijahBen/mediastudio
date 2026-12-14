'use client';
// Small fetch helpers for the browser. The studio keeps working if the database is down — saving just reports it.

export interface AssetRow { id: string; url: string; originalName: string; mime: string; bytes: number; width: number | null; height: number | null; kind: string; createdAt: string }

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || `Request failed (${res.status})`);
  return body as T;
}

function measure(file: File): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve({ w: img.naturalWidth, h: img.naturalHeight }); URL.revokeObjectURL(url); };
    img.onerror = () => { resolve({ w: 0, h: 0 }); URL.revokeObjectURL(url); };
    img.src = url;
  });
}

/** Uploads to /api/assets, which writes the file into /public/uploads and records it in Postgres. */
export async function uploadFile(file: File): Promise<AssetRow> {
  const { w, h } = await measure(file);
  const fd = new FormData();
  fd.append('file', file);
  if (w) { fd.append('width', String(w)); fd.append('height', String(h)); }
  return api<AssetRow>('/api/assets', { method: 'POST', body: fd });
}

export const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
