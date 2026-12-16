import type { Metadata } from 'next';
import { DraftPage } from '@/components/draft/DraftPage';

export const metadata: Metadata = { title: 'Draft Lab' };

export default function Page() {
  return <DraftPage />;
}
