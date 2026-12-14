import { prisma } from '@/lib/db';
import { fail, ok, safe } from '@/lib/http';
import { parsePatch } from '@/lib/validate';

export const runtime = 'nodejs';

export const GET = safe(async () =>
  ok(await prisma.patchProject.findMany({ orderBy: { updatedAt: 'desc' }, take: 200, include: { source: true } })));

export const POST = safe(async (req: Request) => {
  const data = parsePatch(await req.json());
  if (!data) return fail('Invalid body');
  return ok(await prisma.patchProject.create({ data, include: { source: true } }), 201);
});
