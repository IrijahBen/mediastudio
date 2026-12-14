import { ok, safe } from '@/lib/http';
import { endSession } from '@/lib/auth/session';

export const runtime = 'nodejs';

export const POST = safe(async () => { await endSession(); return ok({ signedOut: true }); }, { public: true });
