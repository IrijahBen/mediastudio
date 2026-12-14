'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/client';

export function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      const next = params.get('next');
      // Only follow same-site paths.
      window.location.assign(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
    } catch (err: any) { setError(err.message); setBusy(false); }
  }

  return (
    <main className="page" style={{ maxWidth: 420, paddingTop: 70 }}>
      <h1>Sign in</h1>
      <p className="lede">Media Studio is private. Accounts are created by your admin.</p>
      <form onSubmit={submit} className="tool" style={{ gap: 4 }}>
        <label className="f"><span>Email</span><input className="in" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></label>
        <label className="f"><span>Password</span><input className="in" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <div className="notice" role="alert">{error}</div>}
        <button className="btn primary" style={{ alignSelf: 'stretch', marginTop: 0 }} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="help">Forgot your password? Ask the admin to reset it.</p>
      </form>
    </main>
  );
}
