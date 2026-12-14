import { prisma } from '@/lib/db';
import { fail, ok, safe } from '@/lib/http';
import { parseBatch } from '@/lib/validate';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };

export const GET = safe(async (_r: Request, { params }: Ctx) => {
  const d = await prisma.batch.findUnique({ where: { id: (await params).id } });
  return d ? ok(d) : fail('Not found', 404);
});

export const PUT = safe(async (req: Request, { params }: Ctx) => {
  const p = parseBatch(await req.json());
  if ('error' in p) return fail(p.error!);
  return ok(await prisma.batch.update({ where: { id: (await params).id }, data: p.data }));
});

export const DELETE = safe(async (_r: Request, { params }: Ctx) => {
  await prisma.batch.delete({ where: { id: (await params).id } });
  return ok({ deleted: true });
});
