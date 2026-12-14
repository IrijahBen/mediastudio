import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth/session';
import { AccountForm } from '@/components/AccountForm';

export const metadata = { title: 'Account · Media Studio' };
export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const me = await currentUser();
  if (!me) redirect('/login');
  return <AccountForm email={me.email} name={me.name} />;
}
