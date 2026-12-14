import { prisma } from '@/lib/db';
import { fail, ok, safe } from '@/lib/http';
import { parsePatch } from '@/lib/validate';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };

export const GET = safe(async (_r: Request, { params }: Ctx) => {
  const p = await prisma.patchProject.findUnique({ where: { id: (await params).id }, include: { source: true } });
  return p ? ok(p) : fail('Not found', 404);
});
export const PUT = safe(async (req: Request, { params }: Ctx) => {
  const data = parsePatch(await req.json());
  if (!data) return fail('Invalid body');
  return ok(await prisma.patchProject.update({ where: { id: (await params).id }, data, include: { source: true } }));
});
export const DELETE = safe(async (_r: Request, { params }: Ctx) => {
  await prisma.patchProject.delete({ where: { id: (await params).id } });
  return ok({ deleted: true });
});
