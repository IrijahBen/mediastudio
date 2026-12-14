import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { UPLOAD_DIR } from '@/lib/uploads';

// In production Next only serves /public files that existed when the app was built, so pictures uploaded
// afterwards would 404. This route serves them from UPLOAD_DIR instead (the sign-in check in middleware.ts applies).
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml',
};

export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const notFound = () => new NextResponse('Not found', { status: 404 });
  if (!/^[\w.-]+$/.test(name) || name !== path.basename(name)) return notFound();
  const type = TYPES[name.split('.').pop()!.toLowerCase()];
  if (!type) return notFound();
  try {
    const buf = await readFile(path.join(UPLOAD_DIR, name));
    const headers: Record<string, string> = {
      'Content-Type': type,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    };
    // An SVG opened on its own must not be able to run script.
    if (type === 'image/svg+xml') headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";
    return new NextResponse(new Uint8Array(buf), { headers });
  } catch {
    return notFound();
  }
}
