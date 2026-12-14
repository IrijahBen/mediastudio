import { fail, ok, safe } from '@/lib/http';
import { currentUser } from '@/lib/auth/session';

export const runtime = 'nodejs';

export const GET = safe(async () => {
  const u = await currentUser();
  return u ? ok(u) : fail('Not signed in', 401);
}, { public: true });
