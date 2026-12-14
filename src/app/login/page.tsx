import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { currentUser } from '@/lib/auth/session';
import { LoginForm } from '@/components/LoginForm';

export const metadata = { title: 'Sign in · Media Studio' };
export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await currentUser()) redirect('/');
  return <Suspense fallback={null}><LoginForm /></Suspense>;
}
