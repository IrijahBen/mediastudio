// Browser-side preparation of a photo for digitizing. Embroidery has a handful of thread colours, so a photo is
// reduced first: shrunk, lightly blurred and posterized. More "simplify" = bolder shapes, fewer colours.

import { resolveImage } from '../studio/images';

const LEVELS = [256, 14, 8, 6, 4];   // colour levels per channel
const SIZES = [1000, 420, 280, 200, 140];

export async function preparePhoto(src: string, detail: number): Promise<{ href: string; w: number; h: number }> {
  const base = await resolveImage({ src }, 1200);
  const d = Math.max(0, Math.min(4, Math.round(detail)));
  if (d === 0) return { href: base.href, w: base.w, h: base.h };

  const img = new Image();
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Could not read the picture')); img.src = base.href; });
  const long = Math.min(SIZES[d], Math.max(base.w, base.h));
  const k = long / Math.max(base.w, base.h);
  const sw = Math.max(8, Math.round(base.w * k)), sh = Math.max(8, Math.round(base.h * k));

  const small = document.createElement('canvas');
  small.width = sw; small.height = sh;
  const sctx = small.getContext('2d', { willReadFrequently: true })!;
  sctx.filter = `blur(${d * 0.35}px) saturate(1.15) contrast(1.05)`;
  sctx.drawImage(img, 0, 0, sw, sh);
  sctx.filter = 'none';
  const data = sctx.getImageData(0, 0, sw, sh);
  const step = 255 / (LEVELS[d] - 1);
  for (let i = 0; i < data.data.length; i += 4) {
    data.data[i] = Math.round(data.data[i] / step) * step;
    data.data[i + 1] = Math.round(data.data[i + 1] / step) * step;
    data.data[i + 2] = Math.round(data.data[i + 2] / step) * step;
  }
  sctx.putImageData(data, 0, 0);

  // Scale back up smoothly so the digitizer sees large, clean colour regions.
  const out = document.createElement('canvas');
  out.width = Math.round(sw / k); out.height = Math.round(sh / k);
  const octx = out.getContext('2d')!;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(small, 0, 0, out.width, out.height);
  return { href: out.toDataURL('image/png'), w: out.width, h: out.height };
}
