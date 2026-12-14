'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api } from '@/lib/client';

export interface NavUser { name: string; email: string; role: 'ADMIN' | 'MEMBER' }

export function Nav({ user }: { user: NavUser | null }) {
  const path = usePathname();
  const links = user
    ? [
        { href: '/studio', label: 'Studio' },
        { href: '/batch', label: 'Batch' },
        { href: '/patcher', label: 'Patcher' },
        { href: '/library', label: 'Library' },
        ...(user.role === 'ADMIN' ? [{ href: '/admin/users', label: 'People' }] : []),
      ]
    : [];

  async function signOut() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    window.location.assign('/login');
  }

  return (
    <header className="topbar">
      <Link href="/" className="wordmark"><i /> <span>Media Studio</span></Link>
      <nav className="nav" aria-label="Main">
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path?.startsWith(l.href) ? 'page' : undefined}>{l.label}</Link>
        ))}
      </nav>
      {user && (
        <div className="row" style={{ marginLeft: 'auto', gap: 6 }}>
          <Link href="/account" className="nav-user" title={user.email}>{user.name || user.email}</Link>
          <button className="btn sm ghost" style={{ color: '#aeb4c4', borderColor: '#ffffff30' }} onClick={signOut}>Sign out</button>
        </div>
      )}
    </header>
  );
}
