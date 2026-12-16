# The crawler

The crawler collects ranked games so the site can show **win-rate builds** and **rank averages** that Riot doesn't publish.

**Code:** `src/server/stats/crawler.ts`, run by `netlify/functions/crawl.mts` every **3 minutes**.

## One run, step by step

1. **Pick a rank group** in turn: Iron–Silver → Gold–Platinum → Emerald–Diamond → Master+ → Iron–Silver…
2. **Find seed players.** In each region (`CRAWL_PLATFORMS`, default `euw1,kr,na1`) take a couple (`CRAWL_SEEDS`, default `2`) of the best players of that group: top division, winning record, most LP ([league-exp-v4](https://developer.riotgames.com/apis#league-exp-v4)). Seeds are only a way in.
3. **Read their recent games.** Ranked Solo/Duo games from the last 30 days ([match-v5](https://developer.riotgames.com/apis#match-v5)). Games already counted are skipped.
4. **Record all 10 players.** Matchmaking puts similar ranks together, so every player counts for that group. Each player becomes a small _record_ (`record.ts`): items in buy order, boots (including the 2026 `roleBoundItem` slot), rune page, spells, and the per-minute numbers for the rank averages. Every 3rd game also reads the timeline for starting items and skill order.
5. **Add to running totals** (`aggregate.ts`): `[games, wins]` for every option, per champion × lane × rank group, and sums per role for the rank averages. Single games are **not** stored, and player ids are hashed.
6. **Save** to Netlify Blobs and write a heartbeat.

The Riot client (`src/server/riot/client.ts`) stays under the rate limit (12 requests/second) and on a `429` waits as long as Riot's `Retry-After` header asks, then retries (up to 2 times) ([rate limiting](https://developer.riotgames.com/docs/portal#web-apis_rate-limiting)).

## Storage (Netlify Blobs, store `lolcats-builds`)

| Key                        | Contents                                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `state2`                   | Crawler progress: seed queues per region and group, recently seen game ids, counters                                                      |
| `t2/{championKey}/{group}` | Build totals for one champion and rank group, per lane, for the current and previous patch (`all` players and `best` = seed players only) |
| `bench/{group}`            | Per-role sums for the rank averages, current and previous patch                                                                           |
| `heartbeat`                | Time and result of the last run (or the error)                                                                                            |

When a new patch appears, the current totals become "previous" and new totals start. Older patches are dropped. Rare options are pruned so blobs stay small (`prune()` in `aggregate.ts`).

## Checking that it works

- https://lol-cats.netlify.app/api/builds?op=status shows games counted per group, the last run and the heartbeat.
- https://lol-cats.netlify.app/api/builds?op=bench&group=ALL shows the rank averages and how many games each is based on.
- Netlify dashboard → **Logs → Functions → crawl** shows `[crawl]` log lines.

## Running it locally

There's no scheduler and no Blobs store locally, but you can run one crawl against an in-memory store to see what happens:

```bash
npx tsx -e "import('./src/server/stats/crawler.ts').then(async ({ crawlOnce }) => { const { memoryStore } = await import('./src/server/stats/store.ts'); console.log(await crawlOnce({ key: process.env.RIOT_API_KEY, store: memoryStore(), log: console.log })); })"
```

(`RIOT_API_KEY` must be set in your shell. The data is thrown away afterwards.)

## Limits

- Riot development keys allow 20 requests/second and 100 every 2 minutes. A production key allows much more; ask Riot for one if the site grows.
- Low ranks fill up slower: seeds are top players of the group, and few Iron–Silver games are played by "top" players. Numbers for a group show up once there are enough games (see [analytics-methodology.md](analytics-methodology.md)).
