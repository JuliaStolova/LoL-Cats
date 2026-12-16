# Analytics methodology

How the Players page and the wiki turn match data into scores, comparisons and advice, and where each rule comes from.

**Principles**

1. **Measure, don't guess.** Riot doesn't publish averages per rank, so we measure them from real ranked games ([crawler.md](crawler.md)). The UI says how many games each average is based on.
2. **Every tip cites a source.** Each rule links to the coaching guide or official page that explains _why_ the habit matters ("Why?" links in the UI).
3. **No benchmark, no rule.** A rule that compares you with your rank is skipped while that rank and role have fewer than **100** measured player-games (`MIN_BENCH_GAMES`). The page says "still being measured" instead of showing made-up numbers.
4. **Thresholds are named constants** at the top of `src/lib/match-analysis/mistakes.ts`, so they're easy to find, test and change.

## 1. Rank averages (benchmarks)

**Code:** `src/server/stats/record.ts` (per-game numbers), `crawler.ts` → `addToBench`, `handler.ts` → `benchmarks()`, `src/lib/match-analysis/benchmarks.ts` → `resolveBenchmarks`.

For every player in every crawled game (all 10 players, ranked Solo/Duo, games over 10 minutes, last 30 days) we add these numbers to a running sum per **rank group × role × patch**:

| Metric             | Formula (from [match-v5](https://developer.riotgames.com/apis#match-v5))    |
| ------------------ | --------------------------------------------------------------------------- |
| CS/min             | `(totalMinionsKilled + neutralMinionsKilled) / minutes`                     |
| CS at 10 min       | `challenges.laneMinionsFirst10Minutes + challenges.jungleCsBefore10Minutes` |
| Gold/min           | `goldEarned / minutes`                                                      |
| Damage/min         | `totalDamageDealtToChampions / minutes`                                     |
| Damage share       | `challenges.teamDamagePercentage`                                           |
| Kill participation | `challenges.killParticipation`                                              |
| KDA                | `(kills + assists) / max(1, deaths)`, capped at 20                          |
| Deaths             | `deaths`                                                                    |
| Vision/min         | `visionScore / minutes`                                                     |
| Control wards      | `challenges.controlWardsPlaced`                                             |

The average shown is `sum / games` over the **current and previous patch**.

**Which average you're compared with:** your Solo/Duo rank (or Flex if you have no Solo/Duo rank) picks the group: Iron–Silver, Gold–Platinum, Emerald–Diamond or Master+. If that group has fewer than 100 games for your role, we use all ranks together and say so. If even that is under 100, there is no comparison.

## 2. The 0–100 kitty score

**Code:** `playerScore()` in `src/lib/match-analysis/summarize.ts`. **Tests:** `tests/score.test.ts`.

The score compares a player with **the other players in the same game**, so it needs no external average and works in every rank:

| Part               | Weight (support) | Compared with                                  |
| ------------------ | ---------------- | ---------------------------------------------- |
| KDA                | 30% (30%)        | lobby average KDA, capped at 2.2×              |
| Kill participation | 20% (20%)        | 50%, capped at 2×                              |
| Damage/min         | 20% (20%)        | lane opponent (or lobby average), capped at 2× |
| CS/min             | 15% (5%)         | lane opponent, capped at 1.8×                  |
| Vision/min         | 15% (25%)        | lane opponent, capped at 2×                    |

`score = clamp(0, 100, (weighted average × 5.2 + 0.6 if win) × 10)`.
A player exactly equal to their references scores **52** (58 with a win). Caps stop one stat (e.g. a 20/0 KDA) from carrying the whole score. Supports weigh vision more and CS less because their job differs ([WeCoach: How to play support](https://wecoach.gg/blog/article/how-to-play-support-in-league-of-legends)).

**MVP** = highest score on the winning team, **ACE** = highest score on the losing team (only in games over 5 minutes).
**Team score** = 75% average player score + 25% share of objectives taken (dragons, barons, towers, heralds, voidgrubs).

> The score is a summary for comparing games, not an official Riot rating.

## 3. "What to work on" rules

**Code:** `findMistakes()` in `src/lib/match-analysis/mistakes.ts`. **Tests:** `tests/mistakes.test.ts`.
Only Summoner's Rift games over 5 minutes are analysed.

### Rules that read the match timeline

| Rule                      | Fires when                                                                                              | Sources                                                                                                                                                                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Early deaths              | ≥ 2 deaths before 14:00 (supports: ≥ 3, they roam more)                                                 | [Dignitas: Analysis of deaths](https://dignitas.gg/articles/an-in-depth-analysis-of-deaths-in-league-of-legends), [League Wiki: gold bounties](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties), [Mobalytics: jungler tracking](https://mobalytics.gg/lol/guides/jungler-tracking)        |
| Death before an objective | the enemy takes a dragon, Baron, Herald, Voidgrubs, tower or inhibitor within **60 s** after your death | [Mobalytics: Baron safely](https://mobalytics.gg/blog/lol-5-tips-to-secure-the-baron-safely-in-league-of-legends/), [Dignitas: timers](https://dignitas.gg/articles/blogs/League-of-Legends/6991/the-importance-of-keeping-and-maintaining-timers-in-league-of-legends)                                 |
| Died with unspent gold    | ≥ **1300** gold on hand at death (about one item component)                                             | [Dignitas: transition leads](https://dignitas.gg/articles/cruising-to-victory-how-to-transition-leads-into-wins-in-league-of-legends), [Mobalytics: recall timers](https://mobalytics.gg/lol/guides/5-best-recall-timers)                                                                               |
| Overextending             | ≥ 2 deaths on the enemy half of the map before 20:00                                                    | [Mobalytics: jungler tracking](https://mobalytics.gg/lol/guides/jungler-tracking), [Dignitas: jungle pressure](https://dignitas.gg/articles/blogs/League-of-Legends/8100/campd-dealing-with-jungle-pressure-in-the-toplane)                                                                             |
| Lost your lane lead       | you were > 250 gold ahead of your lane opponent, then ended behind                                      | [Dignitas: stop throwing](https://dignitas.gg/articles/how-to-stop-throwing-league-games), [Dignitas: variance when ahead](https://dignitas.gg/articles/blogs/League-of-Legends/9059/on-minimizing-variance-when-ahead), [gold bounties](https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties) |
| ✅ Never died             | 0 deaths in a 20+ minute game                                                                           | Dignitas: Analysis of deaths                                                                                                                                                                                                                                                                            |

### Rules that compare with your rank (need a benchmark)

| Rule                        | Fires when (vs the measured average of your rank & role)  | Sources                                                                                                                                                                                                                                          |
| --------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Low farm                    | CS/min < **82%** of average (not supports, 15+ min games) | measured data, [Dignitas: why CS matters](https://dignitas.gg/articles/why-kda-doesn-t-matter-an-analysis-of-creep-score-and-why-it-s-so-important), [WeCoach: CS better](https://wecoach.gg/blog/article/how-to-cs-better-in-league-of-legends) |
| ✅ Great farm               | CS/min ≥ **112%**                                         | measured data                                                                                                                                                                                                                                    |
| Low vision                  | vision/min < **70%** (15+ min)                            | measured data, [Mobalytics: warding guide](https://mobalytics.gg/lol/guides/warding-guide), [LoL Theory: vision score](https://blog.loltheory.gg/vision-score-lol/)                                                                              |
| ✅ Great vision             | vision/min ≥ **125%**                                     | measured data                                                                                                                                                                                                                                    |
| Low kill participation      | KP more than **15 points** below average (15+ min)        | measured data, [Mobalytics: teamfighting](https://mobalytics.gg/lol/guides/everything-you-need-to-know-about-team-comps-and-teamfighting)                                                                                                        |
| ✅ High kill participation  | KP **12 points** or more above average                    | measured data                                                                                                                                                                                                                                    |
| Many deaths                 | deaths ≥ max(7, **1.6×** average)                         | measured data, Dignitas: Analysis of deaths                                                                                                                                                                                                      |
| Low damage share (mid, bot) | share < **70%** of average (15+ min)                      | measured data, [Dignitas: measuring performance](https://dignitas.gg/articles/how-to-measure-the-best-stats-for-performance-in-league-of-legends)                                                                                                |
| ✅ Carried the damage       | share ≥ **130%** of average                               | measured data                                                                                                                                                                                                                                    |

Why ratios like 82% and 70%? They mark a clear gap, not normal game-to-game noise: a CS/min 18% under the rank average is roughly 1 CS/min, about 20 minions (420+ gold) over a 20-minute game.

### Rules with no benchmark

| Rule                              | Fires when                                    | Sources                                     |
| --------------------------------- | --------------------------------------------- | ------------------------------------------- |
| No Control Wards                  | 0 control wards in a 20+ minute game          | Mobalytics: warding guide, WeCoach: support |
| Support kept the yellow trinket   | support ends a 15+ min game with Stealth Ward | WeCoach: support, Mobalytics: warding guide |
| Unspent gold at the end of a loss | ≥ 1500 gold unspent                           | Dignitas: transition leads                  |
| ✅ Stole an epic monster          | `challenges.epicMonsterSteals > 0`            | Riot match-v5                               |

## 4. Playstyle tags

**Code:** `src/lib/match-analysis/playstyle.ts`. Averaged over the last Summoner's Rift games (at least 3). Tags that compare with your rank (_Farmer_, _Vision master_, _Teamfighter_, _Carry_, _Survivor_…) use the measured benchmark and are skipped without one. The other tags (_Aggressive jungler_, _Invader_, _Roamer_, _Splitpusher_…) read Riot's own `challenges` fields from match-v5 directly.

## 5. Win-rate builds

**Code:** `src/server/stats/recommend.ts`. **Tests:** `tests/aggregate.test.ts`.

- Every option (item, boots, rune page, spells, skill order…) has _games_ and _wins_ per champion, lane, rank group and patch.
- An option is only eligible if it was picked in at least **5 games and 3%** of the champion's games in that lane (so a 3-game 100% item can't win).
- Eligible options are ranked by a **smoothed win rate**: `(wins + 5) / (games + 10)`. This pulls small samples towards 50% ([additive smoothing](https://en.wikipedia.org/wiki/Additive_smoothing)).
- The wiki shows stats from **50** games and marks them _low confidence_ under **200** (`MIN_STATS_GAMES`, `SOLID_STATS_GAMES`). Below 50 it shows Riot's recommended build instead.

## Changing a rule

1. Change the constant or rule in `mistakes.ts`.
2. If the rule needs a new source, add it to `src/lib/match-analysis/sources.ts`. Only cite a page for something it actually says.
3. Update the table in this file.
4. Add or update a test in `tests/mistakes.test.ts`.
