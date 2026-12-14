import JSZip from 'jszip';

export type ExportType = 'png' | 'jpeg' | 'svg';

function loadSvg(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('The browser could not draw this design.')); };
    img.src = url;
  });
}

export async function svgToCanvas(svg: string, w: number, h: number, scale = 1, background?: string): Promise<HTMLCanvasElement> {
  const img = await loadSvg(svg);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d')!;
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function exportBlob(svg: string, w: number, h: number, type: ExportType, scale = 1): Promise<Blob> {
  if (type === 'svg') return new Blob([svg], { type: 'image/svg+xml' });
  const canvas = await svgToCanvas(svg, w, h, scale, type === 'jpeg' ? '#ffffff' : undefined);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), type === 'jpeg' ? 'image/jpeg' : 'image/png', 0.93),
  );
}

export const extOf = (t: ExportType) => (t === 'jpeg' ? 'jpg' : t);

export async function exportZip(files: { name: string; svg: string; w: number; h: number }[], type: ExportType, scale = 1): Promise<Blob> {
  const zip = new JSZip();
  for (const f of files) zip.file(`${f.name}.${extOf(type)}`, await exportBlob(f.svg, f.w, f.h, type, scale));
  return zip.generateAsync({ type: 'blob' });
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const slug = (s: string) => (s || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'design';
