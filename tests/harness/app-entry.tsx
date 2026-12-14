import { createRoot } from 'react-dom/client';
import { Suspense } from 'react';
import { Studio } from '../../src/components/Studio';
import { Patcher } from '../../src/components/Patcher';
import { Library } from '../../src/components/Library';
import { Batch } from '../../src/components/Batch';
const which = location.hash.slice(1);
createRoot(document.getElementById('root')!).render(<Suspense fallback={null}>{which === 'patcher' ? <Patcher /> : which === 'library' ? <Library /> : which === 'batch' ? <Batch /> : <Studio />}</Suspense>);
