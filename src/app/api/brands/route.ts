import { prisma } from '@/lib/db';
import { fail, ok, safe } from '@/lib/http';
import { parseBrand } from '@/lib/validate';

export const runtime = 'nodejs';

const include = { logo: true };

export const GET = safe(async () =>
  ok(await prisma.brand.findMany({ orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }], include })));

export const POST = safe(async (req: Request) => {
  const data = parseBrand(await req.json());
  if (!data) return fail('Invalid body');
  const first = (await prisma.brand.count()) === 0;
  if (data.isDefault || first) await prisma.brand.updateMany({ data: { isDefault: false } });
  return ok(await prisma.brand.create({ data: { ...data, isDefault: data.isDefault || first }, include }), 201);
});
