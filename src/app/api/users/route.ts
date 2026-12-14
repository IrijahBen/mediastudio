import { prisma } from '@/lib/db';
import { fail, isObj, ok, safe, str } from '@/lib/http';
import { hashPassword, passwordProblem } from '@/lib/auth/password';
import { requireAdmin } from '@/lib/auth/session';

export const runtime = 'nodejs';

const select = { id: true, email: true, name: true, role: true, active: true, createdAt: true } as const;

export const GET = safe(async () => {
  await requireAdmin();
  return ok(await prisma.user.findMany({ orderBy: { createdAt: 'asc' }, select }));
});

/** Admin only: create a member account with a starting password the admin passes on. */
export const POST = safe(async (req: Request) => {
  await requireAdmin();
  const b = await req.json().catch(() => null);
  if (!isObj(b)) return fail('Invalid body');
  const email = str(b.email, 200).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');
  const password = str(b.password, 201);
  const problem = passwordProblem(password);
  if (problem) return fail(problem);
  if (await prisma.user.findUnique({ where: { email } })) return fail('That email already has an account.', 409);
  const user = await prisma.user.create({
    data: { email, name: str(b.name, 80).trim(), passwordHash: await hashPassword(password), role: 'MEMBER' },
    select,
  });
  return ok(user, 201);
});
