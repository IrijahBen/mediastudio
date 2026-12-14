'use client';
import { useState } from 'react';
import { api } from '@/lib/client';

export function AccountForm({ email, name }: { email: string; name: string }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); setError('');
    try { await api('/api/auth/password', { method: 'POST', body: JSON.stringify({ current, next }) }); setMsg('Password changed.'); setCurrent(''); setNext(''); }
    catch (err: any) { setError(err.message); }
  }

  return (
    <main className="page" style={{ maxWidth: 520 }}>
      <h1>Account</h1>
      <p className="lede">{name ? `${name} · ` : ''}{email}</p>
      <form onSubmit={submit} className="tool" style={{ gap: 4 }}>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>Change password</h2>
        <label className="f"><span>Current password</span><input className="in" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} /></label>
        <label className="f"><span>New password</span><input className="in" type="password" autoComplete="new-password" required minLength={10} value={next} onChange={(e) => setNext(e.target.value)} /><p className="help">At least 10 characters.</p></label>
        {error && <div className="notice" role="alert">{error}</div>}
        {msg && <div className="notice info">{msg}</div>}
        <button className="btn primary" style={{ marginTop: 0 }}>Change password</button>
      </form>
    </main>
  );
}
