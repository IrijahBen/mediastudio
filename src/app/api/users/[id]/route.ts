import { prisma } from '@/lib/db';
import { fail, isObj, ok, safe, str } from '@/lib/http';
import { hashPassword, passwordProblem } from '@/lib/auth/password';
import { requireAdmin } from '@/lib/auth/session';

export const runtime = 'nodejs';
type Ctx = { params: Promise<{ id: string }> };
const select = { id: true, email: true, name: true, role: true, active: true, createdAt: true } as const;

/** Admin only: rename, switch off/on, or reset the password of a member. */
export const PATCH = safe(async (req: Request, { params }: Ctx) => {
  const admin = await requireAdmin();
  const id = (await params).id;
  const b = await req.json().catch(() => null);
  if (!isObj(b)) return fail('Invalid body');
  const data: Record<string, unknown> = {};
  if (typeof b.name === 'string') data.name = str(b.name, 80).trim();
  if (typeof b.active === 'boolean') {
    if (id === admin.id && !b.active) return fail('You cannot switch off your own account.');
    data.active = b.active;
  }
  if (typeof b.password === 'string' && b.password) {
    const problem = passwordProblem(b.password);
    if (problem) return fail(problem);
    data.passwordHash = await hashPassword(b.password);
  }
  if (!Object.keys(data).length) return fail('Nothing to change.');
  return ok(await prisma.user.update({ where: { id }, data, select }));
});

export const DELETE = safe(async (_r: Request, { params }: Ctx) => {
  const admin = await requireAdmin();
  const id = (await params).id;
  if (id === admin.id) return fail('You cannot delete your own account.');
  await prisma.user.delete({ where: { id } });
  return ok({ deleted: true });
});
