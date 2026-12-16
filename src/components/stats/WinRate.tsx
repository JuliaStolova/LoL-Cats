import { pct } from '@/lib/utils';

/** "54% WR · 1,234 games (38%)" — green above 53%, red below 47%. */
export function WinRate({
  wr,
  g,
  pick,
  className = '',
}: {
  wr: number;
  g: number;
  pick?: number | null;
  className?: string;
}) {
  const tone =
    wr >= 0.53
      ? 'text-emerald-600 dark:text-emerald-400'
      : wr < 0.47
        ? 'text-rose-600 dark:text-rose-300'
        : 'text-violet-700 dark:text-violet-200';
  return (
    <span
      className={'whitespace-nowrap text-[11px] font-bold ' + className}
      title={
        `${pct(wr)} win rate in ${g.toLocaleString()} games` +
        (pick != null ? ` – picked in ${pct(pick)} of games` : '')
      }
    >
      <span className={tone}>{pct(wr)} WR</span>
      <span className="opacity-60">
        {' '}
        · {g.toLocaleString()} game{g === 1 ? '' : 's'}
        {pick != null ? ` (${pick < 0.01 ? '<1%' : pct(pick)})` : ''}
      </span>
    </span>
  );
}

/** Skill order grid (15 levels × Q W E R). */
export function SkillGrid({
  seq,
  icons,
}: {
  seq: string | null;
  icons?: Partial<Record<'Q' | 'W' | 'E' | 'R', string | null>>;
}) {
  if (!seq) return null;
  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-0.5 text-[10px] font-black">
        <tbody>
          {(['Q', 'W', 'E', 'R'] as const).map((k) => (
            <tr key={k}>
              <td className="pr-1">
                {icons?.[k] ? (
                  <img src={icons[k]!} alt={k} title={k} className="h-6 w-6 rounded-md" />
                ) : (
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-violet-200 dark:bg-white/10">{k}</span>
                )}
              </td>
              {[...seq].map((ch, i) => (
                <td
                  key={i}
                  className={
                    'h-6 w-6 rounded-md text-center align-middle ' +
                    (ch === k
                      ? k === 'R'
                        ? 'bg-wine-500 text-white'
                        : 'bg-violet-600 text-white'
                      : 'bg-violet-100/70 text-transparent dark:bg-white/5')
                  }
                >
                  {ch === k ? i + 1 : '.'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
