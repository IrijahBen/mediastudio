import { Suspense } from 'react';
import { Studio } from '@/components/Studio';

export const metadata = { title: 'Studio · Media Studio' };

export default function StudioPage() {
  return <Suspense fallback={null}><Studio /></Suspense>;
}
