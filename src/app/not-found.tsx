import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

export default function NotFound() {
  return (
    <div className="grid min-h-[50vh] place-items-center text-center">
      <div>
        <Icon name="catSad" className="mx-auto h-16 w-16 text-violet-500" />
        <h1 className="mt-2 font-display text-2xl font-bold">This kitty wandered off</h1>
        <p className="mt-1 text-sm opacity-70">The page you&apos;re looking for doesn&apos;t exist.</p>
        <Link href="/draft" className="mt-4 inline-block rounded-2xl bg-violet-600 px-4 py-2 font-bold text-white">
          Back to the Draft Lab
        </Link>
      </div>
    </div>
  );
}
