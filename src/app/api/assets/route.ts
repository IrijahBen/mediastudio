import { prisma } from '@/lib/db';
import { fail, ok, safe } from '@/lib/http';
import { MAX_BYTES, saveUpload, sniff } from '@/lib/uploads';

export const runtime = 'nodejs';

export const GET = safe(async () => ok(await prisma.asset.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })));

/** multipart/form-data: file (required), width, height (optional, measured in the browser). */
export const POST = safe(async (req: Request) => {
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return fail('Attach an image as "file".');
  if (file.size > MAX_BYTES) return fail(`That file is over ${Math.round(MAX_BYTES / 1048576)} MB.`, 413);
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return fail('Use a JPG, PNG, WebP, GIF or SVG image.', 415);
  const saved = await saveUpload(buf, mime);
  const num = (v: FormDataEntryValue | null) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n) : null; };
  const asset = await prisma.asset.create({
    data: {
      filename: saved.filename, url: saved.url, originalName: file.name.slice(0, 200), mime, bytes: buf.length,
      width: num(form.get('width')), height: num(form.get('height')), kind: mime === 'image/svg+xml' ? 'svg' : 'image',
    },
  });
  return ok(asset, 201);
});
