import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Nav } from '@/components/Nav';
import { currentUser } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Media Studio',
  description: 'Generate news and social posts from templates, and turn pictures into embroidered patches.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#10131a' };

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser().catch(() => null);
  return (
    <html lang="en">
      <body>
        <Nav user={user ? { name: user.name, email: user.email, role: user.role } : null} />
        {children}
      </body>
    </html>
  );
}
