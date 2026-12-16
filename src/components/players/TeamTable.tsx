'use client';

import { useGameData } from '@/components/providers/GameDataProvider';
import { Pill } from '@/components/ui/Pill';
import type { ScoredParticipant } from '@/lib/match-analysis/summarize';
import { cx } from '@/lib/utils';
import { ChampIcon } from './ChampIcon';
import { num, scoreTone } from './format';

export function MvpAce({ p }: { p: ScoredParticipant }) {
  if (p.mvp)
    return (
      <span
        className="rounded-md bg-amber-400 px-1 text-[9px] font-black text-amber-950"
        title="Best score on the winning team"
      >
        MVP
      </span>
    );
  if (p.ace)
    return (
      <span
        className="rounded-md bg-violet-500 px-1 text-[9px] font-black text-white"
        title="Best score on the losing team"
      >
        ACE
      </span>
    );
  return null;
}

/** Five players of one team with KDA, CS, damage, gold and score. */
export function TeamTable({ rows, us, me }: { rows: ScoredParticipant[]; us?: boolean; me: string }) {
  const { byId, champions } = useGameData();
  return (
    <div
      className={
        'overflow-x-auto rounded-2xl p-2 ' + (us ? 'bg-sky-50 dark:bg-sky-500/10' : 'bg-wine-50 dark:bg-wine-500/10')
      }
    >
      <table className="w-full min-w-[480px] text-xs">
        <thead>
          <tr className="text-left opacity-60">
            <th className="p-1">{us ? 'Your team' : 'Enemy team'}</th>
            <th>KDA</th>
            <th>CS</th>
            <th>Damage</th>
            <th>Gold</th>
            <th className="text-right">Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.puuid} className={cx('border-t border-violet-200/40', p.puuid === me && 'font-black')}>
              <td className="p-1">
                <div className="flex items-center gap-2">
                  <ChampIcon
                    champ={byId[p.championName] ?? champions.find((c) => c.key === String(p.championId))}
                    size={28}
                    level={p.champLevel}
                  />
                  <span className="max-w-28 truncate">{p.riotIdGameName || p.championName}</span>
                  <MvpAce p={p} />
                </div>
              </td>
              <td>
                {p.kills}/{p.deaths}/{p.assists}
              </td>
              <td>{p.totalMinionsKilled + p.neutralMinionsKilled}</td>
              <td>{num(p.totalDamageDealtToChampions)}</td>
              <td>{num(p.goldEarned)}</td>
              <td className="text-right">
                <Pill tone={scoreTone(p.score)} className="!text-[10px]">
                  {Math.round(p.score)}
                </Pill>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
