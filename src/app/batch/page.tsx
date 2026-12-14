import { Suspense } from 'react';
import { Batch } from '@/components/Batch';

export const metadata = { title: 'Batch · Media Studio' };

export default function BatchPage() {
  return <Suspense fallback={null}><Batch /></Suspense>;
}
