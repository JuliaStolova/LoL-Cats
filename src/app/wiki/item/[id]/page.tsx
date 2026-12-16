import type { Metadata } from 'next';
import { ItemPage } from '@/components/wiki/ItemPage';

export const metadata: Metadata = { title: 'Item · Kitty Wiki' };

export default async function Page({ params }: PageProps<'/wiki/item/[id]'>) {
  const { id } = await params;
  return <ItemPage id={id} />;
}
