# Data sources

Every number on the site comes from one of these sources. Nothing is hard-coded "from memory" unless the table says _curated_.

## Official Riot data

| Data                                                                     | Source                                                                                                      | Used in                                       |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Champions, items, runes, summoner spells, images, current patch          | [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) (`ddragon.leagueoflegends.com`)         | `src/lib/game-data/ddragon.ts`, everywhere    |
| Riot's in-client recommended item sets, rune pages and playstyle ratings | [CommunityDragon](https://www.communitydragon.org/) (`raw.communitydragon.org`, a mirror of the game files) | `src/lib/game-data/community-dragon.ts`, wiki |
| Player account, rank, match list, matches, timelines                     | [Riot API](https://developer.riotgames.com/apis): `account-v1`, `summoner-v4`, `league-v4`, `match-v5`      | `/api/riot`, crawler                          |
| Seed players for the crawler (top of each rank group)                    | [`league-exp-v4`](https://developer.riotgames.com/apis#league-exp-v4)                                       | crawler                                       |

Routing (which region host to call) follows Riot's [routing values](https://developer.riotgames.com/docs/lol#routing-values): `src/lib/riot/platforms.ts`.

## Measured by LoL Cats

Riot does **not** publish win rates or averages per rank. We measure them ourselves from ranked Solo/Duo games read through the Riot API ([crawler.md](crawler.md)):

| Data                                                                                                                                                 | Endpoint               | Shown as                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------- |
| Item, boots, rune, spell, starting-item and skill-order win rates per champion, lane and rank group                                                  | `/api/builds?op=champ` | Wiki build cards, with _games_ and _pick %_ next to every option |
| Average CS/min, CS@10, gold/min, damage/min, damage share, kill participation, KDA, deaths, vision/min and control wards per **role and rank group** | `/api/builds?op=bench` | Players page comparisons and the benchmark-based tips            |

You can open both endpoints in the browser, e.g. https://lol-cats.netlify.app/api/builds?op=bench&group=GOLD_PLAT.

## Season 2026: boots in the role-quest slot

In season 2026 Riot added **role quests**. Each role has a quest; for **bot lane** the reward is that **boots move into an extra, 7th item slot**, so all six normal slots are free for damage items.

- Official: [2026 Season One gameplay preview](https://www.leagueoflegends.com/en-us/news/dev/dev-2026-season-one-gameplay-preview/), [Patch 26.1 notes](https://www.leagueoflegends.com/en-gb/news/game-updates/patch-26-1-notes/), and later tuning in [Patch 26.9 notes](https://www.leagueoflegends.com/en-au/news/game-updates/league-of-legends-patch-26-9-notes/).
- Summary: [esports.gg: League of Legends 2026 role quests](https://esports.gg/news/league-of-legends/league-of-legends-2026-role-quests).
- In match data the slot is the `roleBoundItem` field on each participant of [match-v5](https://developer.riotgames.com/apis#match-v5). We confirmed this on real ranked games: bot laners' boots are in `roleBoundItem`, not in `item0`–`item5`.

What the code does with it:

| Where                                             | What                                                                                                            |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/server/stats/record.ts`                      | Looks for boots in `roleBoundItem` first, then `item0`–`item6`. Before this fix ADC builds showed **no boots**. |
| `src/lib/wiki/relations.ts`                       | Labels boots _"Boots · role-quest slot"_ for bot lane and explains it (`BOOTS_SLOT_NOTE`).                      |
| `src/lib/wiki/guide.ts`                           | The bot-lane guide mentions that boots don't take a normal slot.                                                |
| `src/components/players/MatchRow.tsx`             | Shows the role-quest item next to the six items, with a gold ring.                                              |
| `tests/record.test.ts`, `tests/summarize.test.ts` | Lock this in with tests.                                                                                        |

## Objective timers used in guides

From the 2026 season changes ([gameplay preview](https://www.leagueoflegends.com/en-us/news/dev/dev-2026-season-one-gameplay-preview/), [esports.gg: Atakhan and Feats of Strength in 2026](https://esports.gg/news/league-of-legends/atakhan-feats-of-strength-league-of-legends-2026), [League Wiki: Voidgrub camp](https://wiki.leagueoflegends.com/en-us/Voidgrub_camp)):

| Objective    | First spawn                            |
| ------------ | -------------------------------------- |
| Dragon       | 5:00, then 5 minutes after it's killed |
| Voidgrubs    | 8:00                                   |
| Rift Herald  | 15:00                                  |
| Baron Nashor | 20:00                                  |
| Atakhan      | removed in 2026                        |

If Riot changes these, update `src/lib/wiki/guide.ts`.

## Coaching sources

The "What to work on" tips link to published coaching guides (Dignitas, Mobalytics, WeCoach, LoL Theory) and the League Wiki. The full list is `src/lib/match-analysis/sources.ts`; which rule uses which source is in [analytics-methodology.md](analytics-methodology.md).

## Curated (hand-written) data

Some things have no official source and are written by hand. They are labelled in the UI as estimates:

| Data                                      | File                                      | Used for                                                 |
| ----------------------------------------- | ----------------------------------------- | -------------------------------------------------------- |
| Champion archetypes, traits, roles        | `src/lib/game-data/champion-knowledge.ts` | Draft Lab scoring, guide wording                         |
| Fallback builds when Riot has no item set | `src/lib/game-data/fallback-builds.ts`    | Wiki (only until the crawler has enough games)           |
| Synergies and counters                    | `src/lib/game-data/champion-knowledge.ts` | Draft Lab, wiki matchups ("kitty-verified" = curated)    |
| Draft win chance                          | `src/lib/draft/engine.ts`                 | A fun estimate, **not** live statistics. The UI says so. |

## Sites we link to instead of reading

DPM.lol, op.gg, u.gg, Lolalytics, League of Graphs and Porofessor have no public API and are protected against scraping. We only **link** to them (`playerLinks()` in `src/lib/match-analysis/riot-api.ts`, `StatLinks` in the wiki).
