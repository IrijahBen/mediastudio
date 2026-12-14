import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { COOKIE, SESSION_SECONDS, signSession, verifySession } from './token';

export interface SessionUser { id: string; email: string; name: string; role: 'ADMIN' | 'MEMBER' }

/** The signed-in user, re-checked against the database on every call so a disabled account stops working at once. */
export async function currentUser(): Promise<SessionUser | null> {
  const uid = await verifySession((await cookies()).get(COOKIE)?.value);
  if (!uid) return null;
  const u = await prisma.user.findUnique({ where: { id: uid }, select: { id: true, email: true, name: true, role: true, active: true } });
  return u && u.active ? { id: u.id, email: u.email, name: u.name, role: u.role } : null;
}

export async function startSession(uid: string) {
  (await cookies()).set(COOKIE, await signSession(uid), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_SECONDS,
  });
}

export async function endSession() { (await cookies()).delete(COOKIE); }

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

export async function requireUser(): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, 'Please sign in.');
  return u;
}

export async function requireAdmin(): Promise<SessionUser> {
  const u = await requireUser();
  if (u.role !== 'ADMIN') throw new HttpError(403, 'Only the admin can do that.');
  return u;
}
