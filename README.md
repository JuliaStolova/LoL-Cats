# LoL Cats

**Every League of Legends champion, drawn as a cat.** A fan site with a draft helper, a champion wiki with win-rate builds measured from real ranked games, and a match-history coach that explains its advice with links to coaching sources.

Live: **https://lol-cats.netlify.app**

![Draft Lab](docs/images/draft.png)

| Page                                 | What it does                                                                                                                                                                        |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Draft Lab** (`/draft`)             | Pick two teams, get suggestions, a win-chance estimate, synergies and counters. Has a Team Shuffler for custom games.                                                               |
| **Kitty Wiki** (`/wiki`)             | Every champion and item. Builds, runes and skill orders by lane and rank, picked by win rate from games our crawler collects. 250+ word guides for each champion and lane.          |
| **Players** (`/players`)             | Look up a Riot ID. Each game gets a 0–100 score, MVP/ACE, a gold-lead chart, "what to work on" tips with sources, and a comparison with the measured average of your rank and role. |
| **Magic 8-Ball** (`/players/8-ball`) | A rude cat predicts your next game. Just for fun.                                                                                                                                   |

## Quick start

You need **Node.js 20 or newer**.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. Everything works without a Riot API key: the Players page has a demo mode.
To look up real players, copy `.env.example` to `.env.local` and add your key (see [Getting started](docs/getting-started.md)).

## Tech stack

| What                                                                                                                            | Why                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [Next.js 16](https://nextjs.org/docs) (App Router)                                                                              | React pages **and** the backend (API routes) in one TypeScript project. Netlify runs it natively. |
| [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (strict)                                         | Typed components; the compiler catches most mistakes before the browser does.                     |
| [Tailwind CSS 4](https://tailwindcss.com/docs)                                                                                  | Styling with utility classes. Theme colours live in `src/app/globals.css`.                        |
| [Vitest](https://vitest.dev/)                                                                                                   | Unit tests in `tests/`.                                                                           |
| [Netlify](https://docs.netlify.com/frameworks/next-js/overview/)                                                                | Hosting, a scheduled function (the crawler) and Netlify Blobs (storage for the crawler's totals). |
| Riot's [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) and [Riot API](https://developer.riotgames.com/apis) | Champion, item and rune data, and match data.                                                     |

Why Next.js and not .NET for the backend? The backend is small (a Riot API proxy, a stats API and a crawler). With Next.js it is in the same language and repository as the frontend, shares the same types, and deploys to Netlify with no extra server. See [Architecture](docs/architecture.md#why-nextjs-for-the-backend).

## Commands

| Command             | What it does                                                      |
| ------------------- | ----------------------------------------------------------------- |
| `npm run dev`       | Development server with hot reload                                |
| `npm run build`     | Production build                                                  |
| `npm start`         | Run the production build locally                                  |
| `npm test`          | Run the unit tests once (`npm run test:watch` to keep watching)   |
| `npm run typecheck` | Type-check the whole project                                      |
| `npm run lint`      | ESLint                                                            |
| `npm run format`    | Format everything with Prettier                                   |
| `npm run check`     | format check + typecheck + lint + tests: run this before you push |

## Project layout

```
src/
  app/                 Pages and API routes (Next.js App Router). Every folder = a URL.
    api/riot/          GET /api/riot   → proxy to the Riot API (keeps the API key on the server)
    api/builds/        GET /api/builds → win-rate builds and rank averages from the crawler
  components/          React components, one folder per page plus shared ui/, layout/, cats/
  lib/                 Logic with no UI: game data, draft engine, match analysis, utils
  server/              Code that only runs on the server: Riot client, crawler, stats
netlify/functions/     The scheduled crawler (runs every 3 minutes on Netlify)
tests/                 Unit tests
docs/                  Documentation (start here ↓)
```

## Documentation

1. [Getting started](docs/getting-started.md): install, API key, first change, deploy
2. [Architecture](docs/architecture.md): how the pieces fit together, data flow, folders
3. [Data sources](docs/data-sources.md): where every number comes from, incl. the 2026 role-quest boots slot
4. [Analytics methodology](docs/analytics-methodology.md): scores, rank averages and every "mistake" rule with its source
5. [Crawler](docs/crawler.md): how ranked games are collected and stored
6. [Contributing](CONTRIBUTING.md): code style, how to add a page / rule / test, pull requests

![Kitty Wiki](docs/images/wiki.png)
![Match history](docs/images/players.png)

## Legal

LoL Cats isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

Code: see [LICENSE](LICENSE).
