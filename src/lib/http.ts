import { NextResponse } from 'next/server';
import { HttpError, requireUser } from '@/lib/auth/session';

export const ok = <T,>(data: T, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/**
 * Wrap a handler so thrown errors become JSON instead of an HTML 500 page.
 * Every handler wrapped in safe() requires a signed-in user unless { public: true } is passed.
 */
export function safe<A extends unknown[]>(fn: (...a: A) => Promise<Response>, opts: { public?: boolean } = {}) {
  return async (...a: A): Promise<Response> => {
    try {
      if (!opts.public) await requireUser();
      return await fn(...a);
    }
    catch (e: any) {
      if (e instanceof HttpError) return fail(e.message, e.status);
      console.error(e);
      if (e?.code === 'P2025') return fail('Not found', 404);
      return fail(process.env.NODE_ENV === 'production' ? 'Server error' : String(e?.message ?? e), 500);
    }
  };
}

export const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
export const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
