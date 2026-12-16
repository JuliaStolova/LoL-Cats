# Getting started

This guide takes you from a fresh clone to a running site, then through your first change.

## 1. Install

You need:

- **Node.js 20+** (`node -v` to check). [Download](https://nodejs.org/)
- **Git**
- An editor. VS Code works well; install the _ESLint_, _Prettier_ and _Tailwind CSS IntelliSense_ extensions.

```bash
git clone https://github.com/JuliaStolova/LoL-Cats.git
```

```bash
cd LoL-Cats
```

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. You'll see the Draft Lab.

## 2. What works without an API key

| Feature                                     | No key                         | With `RIOT_API_KEY`                      |
| ------------------------------------------- | ------------------------------ | ---------------------------------------- |
| Draft Lab, Team Shuffler                    | ✅                             | ✅                                       |
| Wiki: champions, items, runes, guides       | ✅ (Riot's recommended builds) | ✅                                       |
| Wiki: **win-rate** builds per lane and rank | ❌ needs the crawler's data    | ✅ once the crawler has run (on Netlify) |
| Players: real match history                 | ❌ (demo mode instead)         | ✅                                       |
| Players: comparison with rank averages      | ❌                             | ✅ once the crawler has run              |

## 3. Add a Riot API key (optional)

1. Log in at [developer.riotgames.com](https://developer.riotgames.com/) and copy your **Development API key** (it expires every 24 hours) or register a **Personal API key**.
2. Copy `.env.example` to `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

3. Put the key in `.env.local`:

   ```
   RIOT_API_KEY=RGAPI-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   ```

4. Restart `npm run dev`.

> **Never** commit the key or use it in a component. Only files in `src/server/` and `src/app/api/` read `process.env.RIOT_API_KEY`. `.env.local` is in `.gitignore`.

### Using the live crawler data locally

Locally there is no Netlify Blobs store, so `/api/builds` returns empty data and the wiki shows Riot's builds. To see real numbers, you can read them from the live site in the browser: open `https://lol-cats.netlify.app/api/builds?op=bench&group=ALL`. To run the crawler itself locally, see [crawler.md](crawler.md#running-it-locally).

## 4. Before you push

```bash
npm run check
```

That runs the type checker, the linter and the tests. GitHub runs the same on every pull request (`.github/workflows/ci.yml`).

## 5. Your first change: an example

Let's add a new prophecy to the Magic 8-Ball.

1. Open `src/lib/oracle/predictions.ts`.
2. Add a line to `PREDICTIONS`:

   ```ts
   { k: 'troll', t: '{c} says: your wards are in your inventory, not on the map.' },
   ```

   `k` must be one of `'win' | 'lose' | 'int' | 'feed' | 'troll'`. TypeScript tells you if it isn't.

3. Go to http://localhost:3000/players/8-ball and click **Ask the kitty** until you see it.

More recipes (new page, new mistake rule, new test) are in [CONTRIBUTING.md](../CONTRIBUTING.md).

## 6. Deploy

The site runs on **Netlify**:

- Every push to `main` deploys automatically. `netlify.toml` turns on Netlify's Next.js runtime (`@netlify/plugin-nextjs`, which serves the pages and `/api` routes) and adds the crawler function. Without the plugin, the site deploys as static files and every page returns 404.
- Set `RIOT_API_KEY` under **Site configuration → Environment variables** (scopes: _Builds_ and _Functions_).
- Optional variables: `CRAWL_PLATFORMS` (default `euw1,kr,na1`) and `CRAWL_SEEDS` (default `2`).
- If a build fails, Netlify keeps serving the previous version.

Other hosts (Vercel, a Node server) can run the Next.js app with `npm run build && npm start`, but the crawler and its storage are Netlify-specific. Without them, the wiki falls back to Riot's builds.

## Troubleshooting

| Problem                                                  | Fix                                                                                                        |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `Cannot find name 'PageProps'`                           | Run `npm run typecheck`. It runs `next typegen` first, which generates route types.                        |
| Players page says "Live match history isn't switched on" | `RIOT_API_KEY` is missing or the server wasn't restarted.                                                  |
| Riot says `403`                                          | Development keys expire every 24 hours. Get a new one.                                                     |
| Riot says `429`                                          | Rate limit. The page waits and retries by itself; just wait.                                               |
| Images don't load                                        | Data Dragon (`ddragon.leagueoflegends.com`) must be reachable. The site shows an offline banner otherwise. |
