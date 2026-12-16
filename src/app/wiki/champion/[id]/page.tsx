import type { Metadata } from 'next';
import { ChampionPage } from '@/components/wiki/ChampionPage';

export async function generateMetadata({ params }: PageProps<'/wiki/champion/[id]'>): Promise<Metadata> {
  const { id } = await params;
  return { title: `${decodeURIComponent(id)} · Kitty Wiki` };
}

export default async function Page({ params }: PageProps<'/wiki/champion/[id]'>) {
  const { id } = await params;
  return <ChampionPage key={id} id={decodeURIComponent(id)} />;
}
