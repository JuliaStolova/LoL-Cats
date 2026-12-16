import { Icon, type IconName } from '@/components/ui/Icon';
import type { CompStats, DraftAnalysis, Side } from '@/lib/draft/engine';
import { SIDE } from './sides';

/** Blue vs red win chance bar. */
export function WinBar({ p }: { p: number }) {
  const b = Math.round(p * 100);
  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between font-display">
        <span className="text-2xl font-bold text-sky-600 dark:text-sky-300">{b}%</span>
        <span className="text-xs font-bold uppercase tracking-widest opacity-60">Win chance</span>
        <span className="text-2xl font-bold text-wine-600 dark:text-wine-300">{100 - b}%</span>
      </div>
      <div className="flex h-4 overflow-hidden rounded-full bg-wine-400/80">
        <div
          className="h-full rounded-r-full bg-gradient-to-r from-sky-400 to-violet-500 transition-[width] duration-700 ease-out"
          style={{ width: b + '%' }}
        />
      </div>
    </div>
  );
}

/** Early / mid / late strength of both teams. */
export function PhaseChart({ a }: { a: DraftAnalysis }) {
  const bc = a.blue.stats.curve ?? [0, 0, 0];
  const rc = a.red.stats.curve ?? [0, 0, 0];
  const max = Math.max(1, ...bc, ...rc);
  return (
    <div>
      <div className="mb-2 text-xs font-bold uppercase tracking-widest opacity-60">Power curve</div>
      <div className="grid grid-cols-3 gap-3">
        {['Early', 'Mid', 'Late'].map((label, i) => {
          const d = bc[i] - rc[i];
          return (
            <div key={label} className="rounded-2xl bg-violet-50 p-2 text-center dark:bg-white/5">
              <div className="flex h-16 items-end justify-center gap-1.5">
                <div
                  className="w-4 rounded-t-md bg-sky-400 transition-all duration-700"
                  style={{ height: (bc[i] / max) * 100 + '%' }}
                />
                <div
                  className="w-4 rounded-t-md bg-wine-400 transition-all duration-700"
                  style={{ height: (rc[i] / max) * 100 + '%' }}
                />
              </div>
              <div className="mt-1 text-xs font-bold">{label}</div>
              <div
                className={
                  'text-[11px] font-bold ' +
                  (Math.abs(d) < 0.5
                    ? 'opacity-50'
                    : d > 0
                      ? 'text-sky-600 dark:text-sky-300'
                      : 'text-wine-600 dark:text-wine-300')
                }
              >
                {Math.abs(d) < 0.5 ? 'even' : d > 0 ? 'Blue ahead' : 'Red ahead'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const COMP_ROWS: [string, (s: Partial<CompStats>) => string | number, IconName][] = [
  ['Physical / Magic', (s) => `${s.ad ?? 0} / ${s.ap ?? 0}`, 'swords'],
  ['Frontline', (s) => s.front ?? 0, 'shield'],
  ['Engage', (s) => s.engage ?? 0, 'burst'],
  ['Peel', (s) => s.peel ?? 0, 'heart'],
  ['Poke', (s) => s.poke ?? 0, 'target'],
  ['Hypercarries', (s) => s.carry ?? 0, 'star'],
];

export function CompTable({ a }: { a: DraftAnalysis }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-xs uppercase tracking-wider opacity-60">
          <th className="py-1 text-left font-bold text-sky-600 dark:text-sky-300">Blue</th>
          <th />
          <th className="py-1 text-right font-bold text-wine-600 dark:text-wine-300">Red</th>
        </tr>
      </thead>
      <tbody>
        {COMP_ROWS.map(([label, f, icon]) => (
          <tr key={label} className="border-t border-violet-100 dark:border-white/5">
            <td className="py-1.5 font-bold">{f(a.blue.stats)}</td>
            <td className="py-1.5 text-center text-xs opacity-70">
              <span className="inline-flex items-center gap-1">
                <Icon name={icon} className="h-3.5 w-3.5" />
                {label}
              </span>
            </td>
            <td className="py-1.5 text-right font-bold">{f(a.red.stats)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Synergies and comp warnings for both teams. */
export function Notes({ a }: { a: DraftAnalysis }) {
  const list = (side: Side) => {
    const team = a[side];
    return (
      <div>
        <div className={'mb-1 text-xs font-bold uppercase tracking-wider ' + SIDE[side].text}>{SIDE[side].label}</div>
        <ul className="space-y-1 text-sm">
          {team.synergies.slice(0, 4).map((s, i) => (
            <li key={'s' + i} className="flex gap-1.5">
              <span className="mt-0.5 text-wine-500">
                <Icon name="hearts" className="h-4 w-4" />
              </span>
              <span>
                <b>
                  {s.a.name} + {s.b.name}
                </b>{' '}
                <span className="opacity-70">— {s.why}</span>
              </span>
            </li>
          ))}
          {team.notes.map((n, i) => (
            <li key={i} className={'flex gap-1.5 ' + (n.bad ? 'text-rose-600 dark:text-rose-300' : '')}>
              <span className={'mt-0.5 ' + (n.bad ? 'text-rose-500' : 'text-emerald-500')}>
                <Icon name={n.bad ? 'warning' : 'check'} className="h-4 w-4" />
              </span>
              <span>{n.t}</span>
            </li>
          ))}
          {!team.notes.length && !team.synergies.length && <li className="opacity-50">Pick at least 3 kitties…</li>}
        </ul>
      </div>
    );
  };
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {list('blue')}
      {list('red')}
    </div>
  );
}
