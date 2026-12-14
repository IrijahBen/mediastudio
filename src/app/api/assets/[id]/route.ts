import { prisma } from '@/lib/db';
import { ok, safe } from '@/lib/http';
import { removeUpload } from '@/lib/uploads';

export const runtime = 'nodejs';

export const DELETE = safe(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const asset = await prisma.asset.delete({ where: { id } });
  await removeUpload(asset.filename);
  return ok({ deleted: id });
});
