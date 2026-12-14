// Signed session cookie using Web Crypto, so it works in both middleware (Edge) and route handlers (Node).
// Token = base64url(payload).base64url(HMAC-SHA256). Payload: { uid, exp }.

export const COOKIE = 'ms_session';
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

const enc = new TextEncoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error('AUTH_SECRET is not set (use at least 16 random characters).');
  return s;
}

const key = (usage: 'sign' | 'verify') => crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);

export async function signSession(uid: string, seconds = SESSION_SECONDS): Promise<string> {
  const payload = b64(enc.encode(JSON.stringify({ uid, exp: Math.floor(Date.now() / 1000) + seconds })));
  const sig = await crypto.subtle.sign('HMAC', await key('sign'), enc.encode(payload));
  return `${payload}.${b64(sig)}`;
}

/** Returns the user id when the signature is valid and the token has not expired. */
export async function verifySession(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await key('verify'), unb64(sig), enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64(payload)));
    return typeof data.uid === 'string' && data.exp > Date.now() / 1000 ? data.uid : null;
  } catch { return null; }
}
