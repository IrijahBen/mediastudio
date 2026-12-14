import { prisma } from '@/lib/db';
import { fail, isObj, ok, safe, str } from '@/lib/http';
import { verifyPassword } from '@/lib/auth/password';
import { startSession } from '@/lib/auth/session';
import { clearFailures, isLocked, recordFailure } from '@/lib/auth/throttle';

export const runtime = 'nodejs';

// Hash of a random password, so unknown emails cost the same time as wrong passwords.
const DUMMY = 'scrypt$16384$8$1$00000000000000000000000000000000$' + '00'.repeat(64);

export const POST = safe(async (req: Request) => {
  const b = await req.json().catch(() => null);
  if (!isObj(b)) return fail('Enter your email and password.');
  const email = str(b.email, 200).trim().toLowerCase();
  const password = str(b.password, 200);
  if (!email || !password) return fail('Enter your email and password.');
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
  const key = `${email}|${ip}`;
  if (isLocked(key)) return fail('Too many attempts. Try again in 15 minutes.', 429);

  const user = await prisma.user.findUnique({ where: { email } });
  const good = await verifyPassword(password, user?.passwordHash ?? DUMMY);
  if (!user || !good || !user.active) { recordFailure(key); return fail('Wrong email or password.', 401); }
  clearFailures(key);
  await startSession(user.id);
  return ok({ id: user.id, email: user.email, name: user.name, role: user.role });
}, { public: true });
