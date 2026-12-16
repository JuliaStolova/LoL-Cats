import { Icon } from '@/components/ui/Icon';
import { SOURCES, type SourceId } from '@/lib/match-analysis/sources';

/** Small "Why? Mobalytics · Dignitas" links under a finding. */
export function SourceLinks({ ids, label = 'Why?' }: { ids: SourceId[]; label?: string }) {
  if (!ids.length) return null;
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]">
      <span className="font-bold opacity-50">{label}</span>
      {ids.map((id) => {
        const s = SOURCES[id];
        const external = s.url.startsWith('http');
        return (
          <a
            key={id}
            href={s.url}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            title={`${s.title} (${s.publisher})`}
            className="inline-flex items-center gap-0.5 font-semibold text-violet-700 underline decoration-dotted underline-offset-2 hover:text-violet-900 dark:text-violet-300"
          >
            {s.kind === 'data' ? 'measured data' : s.publisher}
            {external && <Icon name="external" className="h-2.5 w-2.5" />}
          </a>
        );
      })}
    </div>
  );
}
