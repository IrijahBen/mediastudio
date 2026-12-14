import { Suspense } from 'react';
import { Patcher } from '@/components/Patcher';

export const metadata = { title: 'Patcher · Media Studio' };

export default function PatcherPage() {
  return <Suspense fallback={null}><Patcher /></Suspense>;
}
