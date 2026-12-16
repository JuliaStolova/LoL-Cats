import type { Metadata } from 'next';
import { WikiBrowser } from '@/components/wiki/WikiBrowser';

export const metadata: Metadata = { title: 'Kitty Wiki' };

export default function Page() {
  return <WikiBrowser />;
}
