# Architecture

## The big picture

```
                      ┌──────────────────────── Browser ────────────────────────┐
                      │  React pages (src/app, src/components)                   │
                      │   ├─ GameDataProvider → Data Dragon (champions, items)   │
                      │   ├─ /api/riot    → match history (Players page)         │
                      │   └─ /api/builds  → win-rate builds, rank averages       │
                      └───────────────┬──────────────────────────┬───────────────┘
                                      │                          │
          ┌───────────── Next.js server (Netlify) ───────────────┼──────────────┐
          │ src/app/api/riot/route.ts   → src/server/riot/proxy.ts → Riot API     │
          │ src/app/api/builds/route.ts → src/server/stats/handler.ts ─┐          │
          └────────────────────────────────────────────────────────────┼─────────┘
                                                                       │ reads
          ┌──── Netlify scheduled function (every 3 min) ────┐   ┌─────▼──────────┐
          │ netlify/functions/crawl.mts                      │──▶│ Netlify Blobs   │
          │  → src/server/stats/crawler.ts → Riot API        │   │ "lolcats-builds"│
          └──────────────────────────────────────────────────┘   └────────────────┘
```

Three kinds of code:

| Folder                                   | Runs where                              | May use                                                                          |
| ---------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------- |
| `src/components/`, `src/app/**/page.tsx` | Browser (and server for the first HTML) | React, hooks, `src/lib/`                                                         |
| `src/lib/`                               | Anywhere                                | Plain TypeScript only. No React (except `hooks/`, `stats/client.ts`), no secrets |
| `src/server/`, `src/app/api/`            | Server only                             | `process.env.RIOT_API_KEY`, Netlify Blobs                                        |

**Rule of thumb:** if code needs the API key, it goes in `src/server/`. Code in `src/server/` is never imported by a component.

## Folders in detail

```
src/
├─ app/                        Next.js App Router: one folder per URL
│  ├─ layout.tsx               <html>, fonts, nav, footer, providers, theme script
│  ├─ globals.css              Tailwind import, theme colours (violet + wine), animations
│  ├─ page.tsx                 "/" → redirects to /draft
│  ├─ draft/page.tsx           /draft
│  ├─ wiki/page.tsx            /wiki
│  ├─ wiki/champion/[id]/      /wiki/champion/Jinx
│  ├─ wiki/item/[id]/          /wiki/item/3006
│  ├─ players/page.tsx         /players
│  ├─ players/8-ball/page.tsx  /players/8-ball
│  └─ api/{riot,builds}/route.ts   GET handlers (thin: they call src/server)
│
├─ components/
│  ├─ ui/          Small reusable pieces: Button, Card, Pill, Icon, Modal, ChampionPicker…
│  ├─ layout/      Nav, Hero, Footer, Tabs, ThemeToggle, Mascot, LoadingScreen
│  ├─ providers/   GameDataProvider (Data Dragon data), MainChampProvider (your "main")
│  ├─ cats/        The SVG cats: CatAvatar + per-champion looks
│  ├─ draft/       Draft Lab and Team Shuffler
│  ├─ wiki/        Champion and item pages, build/rune cards
│  ├─ players/     Match history, match details, charts, 8-Ball
│  └─ stats/       Win-rate display helpers
│
├─ lib/
│  ├─ game-data/       Types, roles, Data Dragon + CommunityDragon loaders, curated knowledge
│  ├─ draft/engine.ts  Draft scoring: comp balance, synergies, counters, suggestions
│  ├─ wiki/            Guide text generator, counters/synergies, boots label
│  ├─ match-analysis/  Everything the Players page computes (see analytics-methodology.md)
│  ├─ riot/            Riot API types and region list (shared by server and browser)
│  ├─ stats/           Rank groups, stats types, browser fetch helpers
│  ├─ hooks/           useLocalState (useState saved in localStorage)
│  └─ utils.ts         Small helpers: cx, pct, mmss, hash, seededRandom…
│
└─ server/
   ├─ http.ts          json() response helper
   ├─ riot/client.ts   Rate-limited Riot API client with retries
   ├─ riot/proxy.ts    /api/riot logic
   └─ stats/           Crawler, storage, aggregation, recommendations, /api/builds logic
```

## How a page loads

1. Next.js sends the HTML for the page (the page files are server components that only export `metadata` and render a client component).
2. `GameDataProvider` (in `layout.tsx`) shows the loading cat, fetches the current patch's champions, items and runes from Data Dragon, then renders the page. Every component can read that data with `useGameData()`.
3. The page component fetches what it needs: `/api/builds` for the wiki stats, `/api/riot` for match history.

Because the page waits for Data Dragon on the client, components can safely read `localStorage` during their first render (see `useLocalState`).

## How a match-history lookup works

```
PlayersTab ──riotApi({op:'profile'})──▶ /api/riot ──▶ account-v1, summoner-v4, league-v4, match-v5 ids
           ──riotApi({op:'match'}) ×N (3 at a time) ──▶ match-v5
           ──loadBenchmarks(rank group + ALL) ──▶ /api/builds?op=bench
           ──summarizeMatch() for each game  (lib/match-analysis/summarize.ts)
MatchRow (click) ──riotApi({op:'timeline'})──▶ analyzeTimeline() + findMistakes()
```

The proxy caches matches for a day (`Cache-Control`), and on a `429` the page waits as long as Riot asks, then retries.

## How the win-rate builds work

The crawler (every 3 minutes) reads ranked games and adds them to running totals in Netlify Blobs. `/api/builds?op=champ` turns the totals for one champion, lane and rank group into a recommendation (`src/server/stats/recommend.ts`). Details: [crawler.md](crawler.md).

## State

| What                                          | Where                                                      |
| --------------------------------------------- | ---------------------------------------------------------- |
| Data Dragon data                              | React context (`GameDataProvider`)                         |
| Your main champion                            | React context + `localStorage` (`MainChampProvider`)       |
| Draft, search box, region, game count, theme… | `localStorage`, keys prefixed `lolcats:` (`useLocalState`) |
| Crawler totals                                | Netlify Blobs store `lolcats-builds`                       |

No database and no user accounts.

## Why Next.js for the backend

The brief allowed Next.js or .NET. We chose Next.js because:

- **One language, one repo.** Frontend and backend are both TypeScript and share types (`src/lib/riot/types.ts` describes Riot's responses once for the proxy, the crawler and the UI).
- **The backend is small.** Two GET endpoints and a scheduled job. A separate .NET service would add a second toolchain, a second deploy and CORS, for little gain.
- **Hosting.** Netlify runs Next.js API routes as functions and has scheduled functions and Blobs built in, so there's no server to manage.

If the backend ever grows (accounts, a real database, heavy jobs), `src/server/` is already separate from the UI and could move to its own service.

## Conventions

- **Imports:** use `@/…` (maps to `src/`). Exception: files the crawler imports (`src/server/stats/*`, `src/server/riot/client.ts`, `src/lib/stats/rank-groups.ts`, `src/lib/riot/*`, `src/lib/game-data/{roles,types}.ts`) use relative imports, because Netlify bundles the scheduled function without the `@` alias.
- **Client components** start with `'use client'`. Pages (`page.tsx`) stay server components so they can export `metadata`.
- **No secrets in `src/lib/` or `src/components/`.**
- Riot data types are in `src/lib/riot/types.ts`. Only the fields we read are typed; add fields there when you need them.
