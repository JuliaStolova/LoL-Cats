import { Icon } from '@/components/ui/Icon';

/** Full-screen "herding kitties" loader shown while Data Dragon loads. */
export function LoadingScreen({ error }: { error?: string }) {
  return (
    <div className="grid min-h-[70vh] place-items-center p-6 text-center">
      <div>
        <div className="loader-cat mx-auto mb-4 grid place-items-center text-violet-600 dark:text-violet-300">
          <Icon name="cat" className="h-16 w-16" />
        </div>
        <p className="font-display text-xl font-bold text-violet-800 dark:text-violet-100">
          {error ? 'The kitties got lost' : 'Herding kitties from the Rift…'}
        </p>
        {error && <p className="mt-2 text-sm opacity-70">{error}</p>}
      </div>
    </div>
  );
}
