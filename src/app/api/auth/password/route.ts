import { prisma } from '@/lib/db';
import { fail, isObj, ok, safe, str } from '@/lib/http';
import { hashPassword, passwordProblem, verifyPassword } from '@/lib/auth/password';
import { requireUser } from '@/lib/auth/session';

export const runtime = 'nodejs';

/** Change your own password. Needs the current one. */
export const POST = safe(async (req: Request) => {
  const me = await requireUser();
  const b = await req.json().catch(() => null);
  if (!isObj(b)) return fail('Invalid body');
  const row = await prisma.user.findUnique({ where: { id: me.id } });
  if (!row || !(await verifyPassword(str(b.current, 200), row.passwordHash))) return fail('Your current password is not right.', 400);
  const next = str(b.next, 201);
  const problem = passwordProblem(next);
  if (problem) return fail(problem);
  await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next) } });
  return ok({ changed: true });
});
