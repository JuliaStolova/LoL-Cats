import type { Metadata } from 'next';
import { PlayersPage } from '@/components/players/PlayersPage';

export const metadata: Metadata = { title: 'Magic 8-Ball' };

export default function Page() {
  return <PlayersPage tab="oracle" />;
}
