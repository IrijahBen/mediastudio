import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

export const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'public/uploads');
export const UPLOAD_URL = (process.env.UPLOAD_URL_PREFIX || '/uploads').replace(/\/$/, '');
export const MAX_BYTES = Number(process.env.MAX_UPLOAD_MB || 12) * 1024 * 1024;

const TYPES: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg',
};

export const extFor = (mime: string) => TYPES[mime];

/** Check the leading bytes so a renamed file can't pass as an image. */
export function sniff(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (buf.subarray(0, 3).toString() === 'GIF') return 'image/gif';
  const head = buf.subarray(0, 512).toString('utf8').trimStart();
  if (head.startsWith('<?xml') || head.startsWith('<svg') || head.includes('<svg')) return 'image/svg+xml';
  return null;
}

/** Uploaded SVGs are served straight from /public, so strip anything that can run script. */
export function cleanSvg(text: string): string {
  return text
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject\s*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/(href\s*=\s*["'])\s*javascript:[^"']*/gi, '$1#');
}

export async function saveUpload(buf: Buffer, mime: string): Promise<{ filename: string; url: string }> {
  const filename = `${Date.now().toString(36)}-${randomBytes(5).toString('hex')}.${TYPES[mime]}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, filename), mime === 'image/svg+xml' ? Buffer.from(cleanSvg(buf.toString('utf8'))) : buf);
  return { filename, url: `${UPLOAD_URL}/${filename}` };
}

export async function removeUpload(filename: string) {
  // filename comes from our own DB, but never let a path escape the upload folder.
  const safeName = path.basename(filename);
  await unlink(path.join(UPLOAD_DIR, safeName)).catch(() => {});
}
