'use client';

import { useState } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Toggle } from '@/components/ui/Toggle';
import { shuffleTeams, type ShufflePlayer, type ShuffleResult } from '@/lib/draft/engine';
import { ROLES, roleInfo } from '@/lib/game-data/roles';
import { useLocalState } from '@/lib/hooks/useLocalState';
import { SIDE } from './sides';

const SAMPLE_NAMES = [
  'Purrcy',
  'Meowgician',
  'Clawdia',
  'Whiskerface',
  'Sir Fluff',
  'Catnip Carl',
  'Mittens',
  'Kitty Ferro',
  'Biscuit',
  'Nyanners',
];
const blankPlayers = (): ShufflePlayer[] => Array.from({ length: 10 }, () => ({ name: '', role: 'fill', team: '' }));
const select =
  'rounded-xl border border-violet-200 bg-white px-2 py-2 text-sm dark:border-violet-400/20 dark:bg-[#2a1736]';

/** Splits up to 10 players into two teams, optionally with roles and random champions. */
export function Shuffler({ goDraft }: { goDraft: (res: ShuffleResult) => void }) {
  const data = useGameData();
  const { byId } = data;
  const [players, setPlayers] = useLocalState('players', blankPlayers);
  const [opts, setOpts] = useLocalState('shuffleOpts', { lockTeams: false, lockRoles: false, champs: false });
  const [res, setRes] = useState<ShuffleResult | null>(null);
  const [spin, setSpin] = useState(0);
  const [copied, setCopied] = useState(false);

  const update = <K extends keyof ShufflePlayer>(i: number, k: K, v: ShufflePlayer[K]) =>
    setPlayers((p) => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const count = players.filter((p) => p.name.trim()).length;
  const doShuffle = () => {
    setRes(shuffleTeams(data, players, opts));
    setSpin((s) => s + 1);
    setCopied(false);
  };
  const asText = () =>
    res
      ? (['blue', 'red'] as const)
          .map(
            (t) =>
              `${t === 'blue' ? 'Blue' : 'Red'} team\n` +
              res[t]
                .filter((p) => p != null)
                .map((p) => `${roleInfo(p.role).label}: ${p.name}${p.champ ? ' (' + byId[p.champ]?.name + ')' : ''}`)
                .join('\n'),
          )
          .join('\n\n')
      : '';

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
      <Card className="anim-rise">
        <SectionTitle
          icon="note"
          sub="Write names, optionally choose a preferred role or team, then lock what should stay and shuffle the rest."
        >
          Players ({count}/10)
        </SectionTitle>
        <div className="space-y-2">
          {players.map((p, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto_auto] gap-2">
              <input
                value={p.name}
                onChange={(e) => update(i, 'name', e.target.value)}
                placeholder={'Player ' + (i + 1)}
                aria-label={'Player ' + (i + 1) + ' name'}
                className="min-w-0 rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm outline-none ring-violet-400 focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"
              />
              <select
                value={p.role}
                onChange={(e) => update(i, 'role', e.target.value as ShufflePlayer['role'])}
                className={select}
                aria-label="Preferred role"
              >
                <option value="fill">Fill</option>
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              <select
                value={p.team}
                onChange={(e) => update(i, 'team', e.target.value as ShufflePlayer['team'])}
                className={select}
                aria-label="Team"
              >
                <option value="">Any team</option>
                <option value="blue">Blue</option>
                <option value="red">Red</option>
              </select>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
          <Toggle
            checked={opts.lockTeams}
            onChange={(v) => setOpts({ ...opts, lockTeams: v })}
            label={
              <>
                <Icon name="lock" className="mr-1 h-4 w-4 align-[-3px]" />
                Lock teams
              </>
            }
          />
          <Toggle
            checked={opts.lockRoles}
            onChange={(v) => setOpts({ ...opts, lockRoles: v })}
            label={
              <>
                <Icon name="lock" className="mr-1 h-4 w-4 align-[-3px]" />
                Lock roles
              </>
            }
          />
          <Toggle
            checked={opts.champs}
            onChange={(v) => setOpts({ ...opts, champs: v })}
            label={
              <>
                <Icon name="paw" className="mr-1 h-4 w-4 align-[-3px]" />
                Roll champions
              </>
            }
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" onClick={doShuffle} disabled={!count}>
            <Icon name="shuffle" className="h-4 w-4" />
            Shuffle!
          </Button>
          <Button onClick={() => setPlayers((ps) => ps.map((p, i) => ({ ...p, name: p.name || SAMPLE_NAMES[i] })))}>
            <Icon name="sparkles" className="h-4 w-4" />
            Fill sample names
          </Button>
          <Button
            variant="wine"
            onClick={() => {
              setPlayers(blankPlayers());
              setRes(null);
            }}
          >
            Clear
          </Button>
        </div>
      </Card>

      <Card className="anim-rise">
        <SectionTitle icon="users">Teams</SectionTitle>
        {!res ? (
          <div className="grid place-items-center py-12 text-center opacity-70">
            {byId.Yuumi && <CatAvatar champ={byId.Yuumi} size={110} animated />}
            <p className="mt-2 text-sm">Add names and hit shuffle — Yuumi will sort you into teams.</p>
          </div>
        ) : (
          <>
            <div key={spin} className="grid gap-3 sm:grid-cols-2">
              {(['blue', 'red'] as const).map((t) => (
                <div key={t} className={'rounded-2xl p-3 ' + SIDE[t].soft}>
                  <div className={'mb-2 font-display font-bold ' + SIDE[t].text}>{SIDE[t].label}</div>
                  <ul className="space-y-1.5">
                    {res[t].map((p, i) => {
                      const champ = p?.champ ? byId[p.champ] : null;
                      return (
                        <li
                          key={i}
                          className="anim-rise flex items-center gap-2"
                          style={{ animationDelay: i * 60 + (t === 'red' ? 30 : 0) + 'ms' }}
                        >
                          <span className="w-9 text-center text-[10px] font-black opacity-60">{ROLES[i].short}</span>
                          {champ && <CatAvatar champ={champ} size={32} showBadge={false} />}
                          <span className="min-w-0 flex-1 truncate text-sm font-bold">
                            {p ? p.name : <span className="opacity-40">—</span>}
                          </span>
                          {champ && <span className="truncate text-xs opacity-70">{champ.name}</span>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={doShuffle}>
                <Icon name="shuffle" className="h-4 w-4" />
                Re-shuffle
              </Button>
              <Button
                onClick={() => {
                  navigator.clipboard?.writeText(asText());
                  setCopied(true);
                }}
              >
                <Icon name={copied ? 'check' : 'clipboard'} className="h-4 w-4" />
                {copied ? 'Copied' : 'Copy teams'}
              </Button>
              {opts.champs && (
                <Button variant="primary" onClick={() => goDraft(res)}>
                  <Icon name="arrowRight" className="h-4 w-4" />
                  Analyse in Draft Lab
                </Button>
              )}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
