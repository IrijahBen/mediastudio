import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth/session';
import { UsersAdmin } from '@/components/UsersAdmin';

export const metadata = { title: 'People · Media Studio' };
export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const me = await currentUser();
  if (!me) redirect('/login');
  if (me.role !== 'ADMIN') redirect('/');
  return <UsersAdmin meId={me.id} />;
}
