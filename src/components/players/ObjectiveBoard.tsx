import { DRAGON_COLOR, DRAGON_NAME, Icon, type IconName } from '@/components/ui/Icon';
import type { MatchSummary } from '@/lib/match-analysis/summarize';
import type { TimelineAnalysis } from '@/lib/match-analysis/timeline';
import { cx } from '@/lib/utils';
import { BLUE, RED } from './format';

/** [match-v5 objective key, icon, label] */
const OBJ: [string, IconName, string][] = [
  ['dragon', 'dragon', 'Dragons'],
  ['horde', 'grubs', 'Voidgrubs'],
  ['riftHerald', 'herald', 'Herald'],
  ['voidGator', 'voidgator', 'Void Gator'],
  ['baron', 'baron', 'Baron'],
  ['tower', 'tower', 'Towers'],
  ['inhibitor', 'inhibitor', 'Inhibitors'],
];

/** Objective scoreboard: one column per objective, your team on top (blue), enemy below (red). */
export function ObjectiveBoard({ s, dragons }: { s: MatchSummary; dragons?: TimelineAnalysis['objectives'] }) {
  const n = (side: 'us' | 'them', k: string) => s.objectives[side][k]?.kills ?? 0;
  // objectives that may not exist in every game only get a column when they happened
  const cols = OBJ.filter(([k]) => k !== 'voidGator' || n('us', k) + n('them', k) > 0);
  const row = (side: 'us' | 'them', label: string, color: string) => (
    <tr>
      <th className="py-1 pr-2 text-left text-xs font-bold" style={{ color }}>
        {label}
      </th>
      {cols.map(([k]) => {
        const v = n(side, k);
        const o = n(side === 'us' ? 'them' : 'us', k);
        return (
          <td key={k} className="px-1 text-center">
            <span
              className={cx(
                'inline-block min-w-7 rounded-lg px-1.5 py-0.5 font-display text-lg font-bold leading-tight',
                v > o ? 'text-white' : 'opacity-80',
              )}
              style={v > o ? { background: color } : undefined}
            >
              {v}
            </span>
          </td>
        );
      })}
    </tr>
  );
  return (
    <div className="rounded-2xl bg-violet-50 p-2 dark:bg-white/5">
      <table className="w-full">
        <thead>
          <tr>
            <th />
            {cols.map(([k, icon, label]) => (
              <th key={k} className="px-1 pb-1 align-bottom" title={label}>
                <div className="flex flex-col items-center gap-0.5 text-violet-800 dark:text-violet-200">
                  <Icon name={icon} className="h-6 w-6" />
                  <span className="text-[10px] font-bold leading-none opacity-70">{label}</span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {row('us', 'Your team', BLUE)}
          {row('them', 'Enemy', RED)}
        </tbody>
      </table>
      {dragons?.length ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-violet-200/60 pt-2 text-xs dark:border-white/10">
          <span className="font-bold opacity-60">Dragon order:</span>
          {dragons.map((d, i) => (
            <span
              key={i}
              title={`${DRAGON_NAME[d.sub ?? ''] ?? 'Dragon'} · ${d.min} min · ${d.us ? 'your team' : 'enemy'}`}
              className="inline-flex items-center gap-1 rounded-full border-2 bg-white px-1.5 py-0.5 font-bold dark:bg-white/5"
              style={{ borderColor: d.us ? BLUE : RED }}
            >
              <span style={{ color: DRAGON_COLOR[d.sub ?? ''] ?? '#7c3aed' }}>
                <Icon name="dragon" className="h-4 w-4" />
              </span>
              {DRAGON_NAME[d.sub ?? ''] ?? 'Dragon'} <span className="opacity-50">{d.min}&apos;</span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
