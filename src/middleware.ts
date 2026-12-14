import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, verifySession } from '@/lib/auth/token';

// First gate: every page, API route and uploaded file needs a validly signed session cookie.
// (Each API handler then re-checks the user in the database, so a disabled account is cut off immediately.)
const OPEN = ['/login', '/api/auth/login', '/api/auth/logout', '/api/auth/me'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Block cross-site form posts / fetches to the API.
  if (pathname.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== req.headers.get('host')) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  }

  if (OPEN.includes(pathname)) return NextResponse.next();

  let uid: string | null = null;
  try { uid = await verifySession(req.cookies.get(COOKIE)?.value); }
  catch { return pathname.startsWith('/api/') ? NextResponse.json({ error: 'Server is missing AUTH_SECRET.' }, { status: 500 }) : new NextResponse('Server is missing AUTH_SECRET. See .env.example.', { status: 500 }); }
  if (uid) return NextResponse.next();

  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|fonts/).*)'] };
