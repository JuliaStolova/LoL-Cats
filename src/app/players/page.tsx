import type { Metadata } from 'next';
import { PlayersPage } from '@/components/players/PlayersPage';

export const metadata: Metadata = { title: 'Players' };

export default function Page() {
  return <PlayersPage tab="players" />;
}
