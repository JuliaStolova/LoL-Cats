'use client';

import { useMemo, useState } from 'react';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ChampionPicker } from '@/components/ui/ChampionPicker';
import { Icon } from '@/components/ui/Icon';
import { Pill } from '@/components/ui/Pill';
import { SectionTitle } from '@/components/ui/SectionTitle';
import {
  analyze,
  bravery,
  braveryBuild,
  buildAround,
  emptyDraft,
  suggest,
  type BraveryBuild,
  type Draft,
  type Side,
} from '@/lib/draft/engine';
import { ROLE_IDS, ROLES } from '@/lib/game-data/roles';
import { useLocalState } from '@/lib/hooks/useLocalState';
import { CompTable, Notes, PhaseChart, WinBar } from './Analysis';
import { SIDE, type SlotRef } from './sides';
import { Suggestions } from './Suggestions';
import { TeamColumn } from './TeamColumn';

const clone = (d: Draft): Draft => JSON.parse(JSON.stringify(d));

/** The draft board: two teams, win chance, analysis and suggestions. Saved in localStorage. */
export function DraftLab() {
  const data = useGameData();
  const [draft, setDraft] = useLocalState<Draft>('draft', emptyDraft);
  const [sel, setSel] = useState<SlotRef>({ side: 'blue', idx: 0, kind: 'pick' });
  const [picker, setPicker] = useState<SlotRef | null>(null);
  const [aroundOpen, setAroundOpen] = useState(false);
  const [braveBuilds, setBraveBuilds] = useLocalState<Record<string, BraveryBuild>>('braveBuilds', {});

  const a = useMemo(() => {
    const champs = (side: Side) => draft[side].map((id) => (id ? data.byId[id] : null));
    return analyze(champs('blue'), champs('red'));
  }, [data, draft]);
  const taken = [...draft.blue, ...draft.red, ...draft.bans.blue, ...draft.bans.red].filter((x): x is string => !!x);

  const setSlot = (side: Side, idx: number, id: string | null, kind: SlotRef['kind'] = 'pick') =>
    setDraft((d) => {
      const n = clone(d);
      if (kind === 'ban') n.bans[side][idx] = id;
      else n[side][idx] = id;
      return n;
    });

  /** Pick, then jump to the next empty slot of that side. */
  const pickAndAdvance = (side: Side, idx: number, id: string) => {
    setSlot(side, idx, id);
    const next = draft[side].findIndex((x, i) => !x && i !== idx);
    if (next >= 0) setSel({ side, idx: next, kind: 'pick' });
  };

  const runBravery = (sides: Side[]) => {
    const d = bravery(data, draft, sides);
    setDraft(d);
    const builds: Record<string, BraveryBuild> = {};
    for (const s of sides) for (const id of d[s]) if (id) builds[id] = braveryBuild(data);
    setBraveBuilds(builds);
  };

  const autofill = () => {
    const d = clone(draft);
    for (const s of ['blue', 'red'] as const)
      d[s].forEach((id, i) => {
        if (id) return;
        const best = suggest(data, d, s, i, 1)[0];
        if (best) d[s][i] = best.c.id;
      });
    setDraft(d);
  };

  const reset = () => {
    setDraft(emptyDraft());
    setBraveBuilds({});
    setSel({ side: 'blue', idx: 0, kind: 'pick' });
  };

  const column = (side: Side) => (
    <TeamColumn
      draft={draft}
      side={side}
      sel={sel}
      setSel={setSel}
      openPicker={setPicker}
      clear={(s, i, k) => setSlot(s, i, null, k)}
      analysis={a}
      braveBuilds={braveBuilds}
    />
  );

  return (
    <div className="space-y-4">
      <Card className="anim-rise">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => runBravery(['blue', 'red'])}>
            <Icon name="dice" className="h-4 w-4" />
            Bravery draft
          </Button>
          <Button onClick={() => runBravery([sel.side])}>
            <Icon name="dice" className="h-4 w-4" />
            Bravery {sel.side} only
          </Button>
          <Button onClick={() => setAroundOpen(true)}>
            <Icon name="yarn" className="h-4 w-4" />
            Build around a champion
          </Button>
          <Button onClick={autofill}>
            <Icon name="sparkles" className="h-4 w-4" />
            Auto-complete
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              setDraft((d) => ({ blue: d.red, red: d.blue, bans: { blue: d.bans.red, red: d.bans.blue } }))
            }
          >
            <Icon name="swap" className="h-4 w-4" />
            Swap sides
          </Button>
          <Button variant="wine" onClick={reset}>
            <Icon name="reset" className="h-4 w-4" />
            Reset
          </Button>
        </div>
        <p className="mt-2 text-xs opacity-60">
          Tap a slot to get suggestions for it, or the pencil to choose a champion yourself. “Build around” fills the
          selected side around one champion and counters the enemy picks.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr_1fr]">
        <div className="order-1">{column('blue')}</div>
        <div className="order-3 space-y-4 lg:order-2">
          <Card className="anim-rise space-y-5">
            <WinBar p={a.winBlue} />
            <PhaseChart a={a} />
            <CompTable a={a} />
          </Card>
          <Card className="anim-rise">
            <SectionTitle icon="flask">Team analysis</SectionTitle>
            <Notes a={a} />
            {a.matchups.length > 0 && (
              <div className="mt-4">
                <div className="mb-1 text-xs font-bold uppercase tracking-wider opacity-60">Lane matchups</div>
                <ul className="space-y-1 text-sm">
                  {a.matchups.map((m) => (
                    <li key={m.role} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        <b className="text-sky-600 dark:text-sky-300">{m.a.name}</b> vs{' '}
                        <b className="text-wine-600 dark:text-wine-300">{m.e.name}</b>
                      </span>
                      <Pill tone={Math.abs(m.s) < 1 ? 'violet' : m.s > 0 ? 'good' : 'bad'}>
                        {Math.abs(m.s) < 1 ? 'Even' : m.s > 0 ? 'Blue' : 'Red'}
                      </Pill>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
        <div className="order-2 lg:order-3">{column('red')}</div>
      </div>

      {sel.kind === 'pick' && <Suggestions draft={draft} sel={sel} onPick={pickAndAdvance} />}
      <p className="text-center text-xs opacity-50">
        Win chance is a fun estimate from team-comp heuristics (damage mix, frontline, engage, counters & synergies) —
        not live ranked statistics.
      </p>

      <ChampionPicker
        open={!!picker}
        onClose={() => setPicker(null)}
        role={picker?.kind === 'pick' ? ROLE_IDS[picker.idx] : ''}
        title={
          picker ? (picker.kind === 'ban' ? 'Ban a champion' : `Pick ${picker.side} ${ROLES[picker.idx].label}`) : ''
        }
        disabled={taken}
        onPick={(id) => {
          if (!picker) return;
          if (picker.kind === 'ban') setSlot(picker.side, picker.idx, id, 'ban');
          else pickAndAdvance(picker.side, picker.idx, id);
        }}
      />
      <ChampionPicker
        open={aroundOpen}
        onClose={() => setAroundOpen(false)}
        title={`Build ${SIDE[sel.side].label} around…`}
        disabled={[...draft.bans.blue, ...draft.bans.red, ...draft[sel.side === 'blue' ? 'red' : 'blue']].filter(
          (x): x is string => !!x,
        )}
        onPick={(id) => {
          setDraft(buildAround(data, draft, sel.side, id));
          setBraveBuilds({});
        }}
      />
    </div>
  );
}
