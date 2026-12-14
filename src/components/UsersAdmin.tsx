'use client';
import { useEffect, useState } from 'react';
import { api, when } from '@/lib/client';

interface UserRow { id: string; email: string; name: string; role: 'ADMIN' | 'MEMBER'; active: boolean; createdAt: string }

function suggest(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const a = new Uint32Array(14); crypto.getRandomValues(a);
  return [...a].map((n) => chars[n % chars.length]).join('');
}

export function UsersAdmin({ meId }: { meId: string }) {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: suggest() });
  const [busy, setBusy] = useState(false);

  const load = () => api<UserRow[]>('/api/users').then(setUsers).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setNote('');
    try {
      await api('/api/users', { method: 'POST', body: JSON.stringify(form) });
      setNote(`Account created for ${form.email}. Give them this password: ${form.password}  — it is not shown again.`);
      setForm({ name: '', email: '', password: suggest() });
      load();
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  }

  async function patch(u: UserRow, body: object, done: string) {
    setError(''); setNote('');
    try { await api(`/api/users/${u.id}`, { method: 'PATCH', body: JSON.stringify(body) }); setNote(done); load(); }
    catch (err: any) { setError(err.message); }
  }

  async function reset(u: UserRow) {
    const password = suggest();
    if (!confirm(`Reset the password for ${u.email}?`)) return;
    await patch(u, { password }, `New password for ${u.email}: ${password}  — it is not shown again.`);
  }

  async function remove(u: UserRow) {
    if (!confirm(`Delete ${u.email}? Their designs stay in the library.`)) return;
    setError(''); setNote('');
    try { await api(`/api/users/${u.id}`, { method: 'DELETE' }); setNote(`${u.email} was deleted.`); load(); } catch (err: any) { setError(err.message); }
  }

  return (
    <main className="page">
      <h1>People</h1>
      <p className="lede">Only you, the admin, can add people. They sign in with the email and password you give them and can change the password later under Account.</p>
      {error && <div className="notice" role="alert">{error}</div>}
      {note && <div className="notice info" style={{ whiteSpace: 'pre-wrap', userSelect: 'all' }}>{note}</div>}

      <h2 className="sec" style={{ marginTop: 10 }}>Add a person</h2>
      <form onSubmit={add} className="tool" style={{ minHeight: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 14 }}>
        <label className="f" style={{ flex: '1 1 180px', marginBottom: 0 }}><span>Name</span><input className="in" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="f" style={{ flex: '1 1 240px', marginBottom: 0 }}><span>Email</span><input className="in" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label className="f" style={{ flex: '1 1 220px', marginBottom: 0 }}><span>Starting password</span><input className="in" required minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        <button className="btn primary" style={{ marginTop: 0 }} disabled={busy}>Add person</button>
      </form>

      <h2 className="sec">Everyone</h2>
      <div className="cards" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(300px, 100%), 1fr))' }}>
        {users?.map((u) => (
          <div className="card" key={u.id}>
            <div className="body">
              <b>{u.name || u.email}{u.id === meId ? ' (you)' : ''}</b>
              <span className="meta">{u.email}</span>
              <span className="meta">{u.role === 'ADMIN' ? 'Admin' : 'Member'} · {u.active ? 'Active' : 'Switched off'} · added {when(u.createdAt)}</span>
            </div>
            {u.role !== 'ADMIN' && (
              <div className="acts" style={{ flexWrap: 'wrap' }}>
                <button className="btn sm" onClick={() => reset(u)}>Reset password</button>
                <button className="btn sm" onClick={() => patch(u, { active: !u.active }, u.active ? `${u.email} is switched off.` : `${u.email} is active again.`)}>{u.active ? 'Switch off' : 'Switch on'}</button>
                <button className="btn sm danger" onClick={() => remove(u)}>Delete</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
