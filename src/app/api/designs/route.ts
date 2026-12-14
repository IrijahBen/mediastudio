import { prisma } from '@/lib/db';
import { fail, ok, safe } from '@/lib/http';
import { parseDesign } from '@/lib/validate';

export const runtime = 'nodejs';

export const GET = safe(async () =>
  ok(await prisma.design.findMany({ orderBy: { updatedAt: 'desc' }, take: 200 })));

export const POST = safe(async (req: Request) => {
  const p = parseDesign(await req.json());
  if ('error' in p) return fail(p.error!);
  return ok(await prisma.design.create({ data: p.data }), 201);
});
