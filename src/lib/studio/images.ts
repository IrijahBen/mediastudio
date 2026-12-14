// Browser-side image preparation. Uploaded pictures live in /public/uploads; before a design is drawn they are
// converted to data: URLs (downscaled) so the SVG is self-contained — it exports to PNG/JPG/SVG without network.

import type { Brand, ImageValue, ResolvedImage, Values } from './types';
import { templateById } from './templates';

const cache = new Map<string, Promise<{ href: string; w: number; h: number }>>();

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image ${src}`));
    img.src = src;
  });
}

async function prepare(src: string, maxDim: number) {
  const img = await load(src);
  const nw = img.naturalWidth || 1000, nh = img.naturalHeight || 1000;
  const scale = Math.min(1, maxDim / Math.max(nw, nh));
  const w = Math.max(1, Math.round(nw * scale)), h = Math.max(1, Math.round(nh * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
  const alpha = /\.(png|webp|svg|gif)(\?|$)/i.test(src) || src.startsWith('data:image/png') || src.startsWith('data:image/svg');
  return { href: canvas.toDataURL(alpha ? 'image/png' : 'image/jpeg', 0.9), w, h };
}

export function resolveImage(v: ImageValue, maxDim = 2200): Promise<ResolvedImage> {
  const key = `${v.src}@${maxDim}`;
  let p = cache.get(key);
  if (!p) { p = prepare(v.src, maxDim); cache.set(key, p); p.catch(() => cache.delete(key)); }
  return p.then((r) => ({ ...r, fx: v.fx ?? 0.5, fy: v.fy ?? 0.5 }));
}

/** Resolve every picture a template uses. A picture that fails to load is skipped, not fatal. */
export async function resolveImages(templateId: string, values: Values, brand: Brand): Promise<Record<string, ResolvedImage>> {
  const jobs: [string, ImageValue][] = [];
  for (const f of templateById(templateId).fields) {
    const val = values[f.key] as ImageValue | null | undefined;
    if (f.type === 'image' && val?.src) jobs.push([f.key, val]);
  }
  if (brand.logo?.src) jobs.push(['brand.logo', brand.logo]);
  const out: Record<string, ResolvedImage> = {};
  await Promise.all(jobs.map(async ([key, val]) => {
    try { out[key] = await resolveImage(val, key === 'brand.logo' ? 600 : 2200); } catch { /* skip */ }
  }));
  return out;
}
