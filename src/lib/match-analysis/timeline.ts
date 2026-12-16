/** Gold leads over time, a short "story" of the game and objective times, from a (slim) timeline. */
import type { Timeline } from '@/lib/riot/types';
import type { MatchSummary } from './summarize';

export interface StoryLine {
  good: boolean;
  team?: boolean;
  t: string;
}

export interface TimelineAnalysis {
  /** Team gold difference per minute (positive = your team ahead). */
  team: number[];
  /** Gold difference vs the lane opponent per minute, or null without an opponent. */
  lane: number[] | null;
  story: StoryLine[];
  objectives: { min: number; us: boolean; what?: string; sub?: string }[];
  /** Minute the lane lead was lost (and the game ended behind in lane), or null. */
  lostLead: number | null;
  lostLeadPeak: number | null;
  raw: Timeline;
}

const fmtGold = (g: number) =>
  (Math.abs(g) >= 1000 ? (Math.abs(g) / 1000).toFixed(1) + 'k' : Math.abs(Math.round(g))) + ' gold';

/** Splits a series into "ahead" / "behind" stretches (at least two minutes long). */
function segments(arr: number[], threshold: number) {
  const out: { st: 'ahead' | 'behind' | 'even'; from: number; to: number; peak: number }[] = [];
  let cur: (typeof out)[number] | null = null;
  arr.forEach((v, i) => {
    const st = v > threshold ? 'ahead' : v < -threshold ? 'behind' : 'even';
    if (!cur || cur.st !== st) {
      if (cur) out.push(cur);
      cur = { st, from: i, to: i, peak: v };
    } else {
      cur.to = i;
      if (Math.abs(v) > Math.abs(cur.peak)) cur.peak = v;
    }
  });
  if (cur) out.push(cur);
  return out.filter((x) => x.st !== 'even' && x.to - x.from >= 1);
}

export function analyzeTimeline(tl: Timeline, s: MatchSummary): TimelineAnalysis {
  const pidOf = (puuid: string) => tl.info.participants.find((p) => p.puuid === puuid)?.participantId;
  const meId = pidOf(s.me.puuid);
  const oppId = s.opp ? pidOf(s.opp.puuid) : undefined;
  const usIds = s.team.map((p) => pidOf(p.puuid));
  const themIds = s.enemy.map((p) => pidOf(p.puuid));
  const gold = (f: Timeline['info']['frames'][number], id: number | undefined) =>
    id != null ? (f.participantFrames[id]?.totalGold ?? 0) : 0;
  const sum = (f: Timeline['info']['frames'][number], ids: (number | undefined)[]) =>
    ids.reduce<number>((acc, id) => acc + gold(f, id), 0);

  const team = tl.info.frames.map((f) => sum(f, usIds) - sum(f, themIds));
  const lane = oppId != null ? tl.info.frames.map((f) => gold(f, meId) - gold(f, oppId)) : null;

  const story: StoryLine[] = [];
  let lostLead: number | null = null;
  let lostLeadPeak: number | null = null;
  if (lane) {
    for (const x of segments(lane, 250))
      story.push({
        good: x.st === 'ahead',
        t:
          x.st === 'ahead'
            ? `You led your lane from ${x.from}–${x.to} min (peak +${fmtGold(x.peak)})`
            : `You were behind your laner from ${x.from}–${x.to} min (down to −${fmtGold(x.peak)})`,
      });
    // the last minute where a lead (> 250 gold) dropped back
    let lastLead: number | null = null;
    lane.forEach((v, i) => {
      if (v > 250 && lane[i + 1] !== undefined && lane[i + 1] <= 250) lastLead = i + 1;
    });
    if (lastLead && lane[lane.length - 1] < 0) {
      story.push({ good: false, t: `…and lost that lead around minute ${lastLead}` });
      lostLead = lastLead;
      lostLeadPeak = Math.round(Math.max(...lane.slice(0, lastLead)) / 10) * 10;
    }
  }
  for (const x of segments(team, 1000))
    story.push({
      good: x.st === 'ahead',
      team: true,
      t:
        x.st === 'ahead'
          ? `Your team was ahead from ${x.from}–${x.to} min (peak +${fmtGold(x.peak)})`
          : `Enemy team was ahead from ${x.from}–${x.to} min (up to ${fmtGold(x.peak)})`,
    });

  const objectives: TimelineAnalysis['objectives'] = [];
  for (const f of tl.info.frames)
    for (const e of f.events ?? [])
      if (e.type === 'ELITE_MONSTER_KILL')
        objectives.push({
          min: Math.round(e.timestamp / 60000),
          us: e.killerTeamId ? e.killerTeamId === s.me.teamId : usIds.includes(e.killerId),
          what: e.monsterType,
          sub: e.monsterSubType,
        });
  return { team, lane, story, objectives, lostLead, lostLeadPeak, raw: tl };
}
