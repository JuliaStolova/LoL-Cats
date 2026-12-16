'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { SectionTitle } from '@/components/ui/SectionTitle';
import {
  loadItemSets,
  loadPlaystyle,
  loadRiotRecs,
  runePagesFor,
  type ItemSet,
  type Playstyle,
  type RiotRecs,
} from '@/lib/game-data/community-dragon';
import { abilityImg, loadChampionDetail } from '@/lib/game-data/ddragon';
import { roleInfo } from '@/lib/game-data/roles';
import type { ChampionDetail, Role } from '@/lib/game-data/types';
import { readLocal, useLocalState } from '@/lib/hooks/useLocalState';
import { normalizeGroup, useBuildStats } from '@/lib/stats/client';
import type { RankGroupFilter } from '@/lib/stats/rank-groups';
import { countersOf, goodVs, synergyList } from '@/lib/wiki/relations';
import { cleanText } from '@/lib/utils';
import { ChampList, Skeleton } from './bits';
import { ChampionHero } from './ChampionHero';
import { Filters } from './Filters';
import { AbilitiesCard, GuideCard, PlaystyleCard } from './InfoCards';
import { BuildCard, RunesCard } from './RiotCards';
import { StatsBuildCard, StatsNote, StatsRunesCard } from './StatsCards';

/** /wiki/champion/[id] (rendered with key={id}) — builds, runes, guide, abilities, matchups. */
export function ChampionPage({ id }: { id: string }) {
  const data = useGameData();
  const c = data.byId[id];

  const [role, setRole] = useState<Role>(c?.roles[0] ?? 'mid');
  // Default rank = the player's own rank group, remembered from the Players page.
  const [rawGroup, setGroup] = useLocalState<RankGroupFilter>('wikiRank', () =>
    normalizeGroup(readLocal('myBracket', 'ALL')),
  );
  const group = normalizeGroup(rawGroup);
  const [who, setWho] = useLocalState<'all' | 'best'>('wikiWho', 'all');

  const [detail, setDetail] = useState<ChampionDetail | null | false>(null);
  const [recs, setRecs] = useState<RiotRecs | null | undefined>(undefined);
  const [sets, setSets] = useState<ItemSet[] | undefined>(undefined);
  const [play, setPlay] = useState<Playstyle | null>(null);
  const stats = useBuildStats(c ?? null, group, role, who);

  useEffect(() => {
    if (!c) return;
    // The route renders this component with key={id}, so state starts fresh for every champion.
    let alive = true;
    loadChampionDetail(data.version, c.id).then((d) => alive && setDetail(d ?? false));
    loadRiotRecs().then(
      (r) => alive && setRecs(r),
      () => alive && setRecs(null),
    );
    loadItemSets(data, c).then((x) => alive && setSets(x));
    loadPlaystyle(c).then((x) => alive && setPlay(x));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      alive = false;
    };
  }, [c, data]);

  const related = useMemo(
    () => (c ? { counters: countersOf(data, c), good: goodVs(data, c), syn: synergyList(data, c) } : null),
    [c, data],
  );

  if (!c || !related)
    return (
      <Card>
        Unknown kitty.{' '}
        <Link className="font-bold underline" href="/wiki">
          Back
        </Link>
      </Card>
    );

  const abilityIcon = (g: 'spell' | 'passive', file: string) =>
    data.version ? abilityImg(data.version, g, file) : null;
  const skillIcons = detail
    ? Object.fromEntries(detail.spells.map((s, i) => ['QWER'[i], abilityIcon('spell', s.image.full)]))
    : undefined;
  const rec = stats.status === 'ok' ? stats.data.rec : null;

  return (
    <div>
      <ChampionHero c={c} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Filters
            c={c}
            role={role}
            setRole={setRole}
            group={group}
            setGroup={setGroup}
            who={who}
            setWho={setWho}
            coverage={stats.status === 'ok' || stats.status === 'thin' ? stats.data.coverage : undefined}
          />
          {stats.status === 'loading' ? (
            <Card>
              <Skeleton />
            </Card>
          ) : rec ? (
            <>
              <StatsBuildCard c={c} role={role} group={group} rec={rec} skillIcons={skillIcons} />
              <StatsRunesCard rec={rec} recs={recs} />
            </>
          ) : (
            <>
              <StatsNote
                status={stats.status === 'thin' ? 'thin' : 'unavailable'}
                games={stats.status === 'thin' ? (stats.data.rec?.games ?? 0) : 0}
                group={group}
                roleLabel={roleInfo(role).label}
                c={c}
                who={who}
              />
              <BuildCard c={c} role={role} sets={sets} />
              <RunesCard
                c={c}
                role={role}
                pagesFor={recs === undefined ? undefined : recs ? runePagesFor(recs, c) : null}
              />
            </>
          )}
          <GuideCard c={c} role={role} d={detail} rec={rec} />
          <AbilitiesCard d={detail} abilityIcon={abilityIcon} />
        </div>
        <div className="space-y-4">
          {play?.playstyleInfo && <PlaystyleCard play={play} />}
          <Card className="anim-rise space-y-4">
            <SectionTitle icon="swords">Matchups</SectionTitle>
            <ChampList title="Countered by" icon="catAngry" list={related.counters} empty="No hard counters known." />
            <ChampList title="Good against" icon="catSmirk" list={related.good} empty="Plays fair with everyone." />
          </Card>
          <Card className="anim-rise">
            <SectionTitle icon="hearts">Synergies</SectionTitle>
            <ChampList list={related.syn} showWhy empty="A lone cat." />
          </Card>
          {detail && detail.enemytips.length > 0 && (
            <Card className="anim-rise">
              <SectionTitle icon="eye">Playing against {c.name}</SectionTitle>
              <ul className="space-y-1 text-sm opacity-85">
                {detail.enemytips.map((t, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-0.5 text-rose-500">
                      <Icon name="warning" className="h-4 w-4" />
                    </span>
                    <span>{cleanText(t)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card className="anim-rise">
            <SectionTitle icon="scroll">Lore</SectionTitle>
            <p className="text-sm leading-relaxed opacity-80">{cleanText(detail ? detail.lore : c.blurb)}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
