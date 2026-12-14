import { prisma } from '@/lib/db';
import { fail, ok, safe } from '@/lib/http';
import { parseBrand } from '@/lib/validate';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };

export const PUT = safe(async (req: Request, { params }: Ctx) => {
  const data = parseBrand(await req.json());
  if (!data) return fail('Invalid body');
  const { id } = await params;
  if (data.isDefault) await prisma.brand.updateMany({ where: { id: { not: id } }, data: { isDefault: false } });
  return ok(await prisma.brand.update({ where: { id }, data, include: { logo: true } }));
});

export const DELETE = safe(async (_r: Request, { params }: Ctx) => {
  await prisma.brand.delete({ where: { id: (await params).id } });
  return ok({ deleted: true });
});
