# 🐱 LoL Cats

**Every League of Legends champion, reimagined as a cute cat.** A static fan site with a draft helper, a champion & item wiki that stays on the current patch, player lookup with match analysis, and a rude magic 8-ball kitty.

![Draft Lab](docs/screenshot-draft.png)

## ✨ Pages

### 1. 🧪 Draft Lab
- **Draft board**: blue & red teams, 5 roles each, plus 5 bans per side.
- **Suggestions**: tap any slot to get the best picks for that role, scored on team-comp balance (physical/magic mix, frontline, engage, peel), lane counters and synergies with your teammates.
- **Win chance**, **power curve** (early / mid / late), comp stats, synergies found and lane-matchup verdicts.
- **Build around a champion**: pick one champion and the rest of the team is filled around it, countering the enemy picks.
- **Auto-complete**, **swap sides** and **reset**.
- **🎲 Bravery**: a random draft where every champion still fits its role, with random items for extra chaos.
- **🔀 Team Shuffler**: write 10 names, set preferred roles or teams, **lock teams** and/or **lock roles**, then shuffle. You can also roll random champions, copy the teams, or send them to the Draft Lab.

### 2. 📚 Kitty Wiki
- Search any **champion** to see, per role: the build (starting items, boots, first item, next items, situational), rune pages with shards, summoner spells, an early/mid/late game plan, Riot's playstyle ratings and tips, abilities, counters, good matchups and synergies.
- **Builds by win rate, per lane and per rank group**: pick any of the 5 lanes, a rank group (Iron–Silver, Gold–Platinum, Emerald–Diamond, Master+) and *All players* or *Best players only*. A crawler on Netlify starts from the best players of each group (top division, winning record, highest LP) in EUW, KR and NA, reads their recent ranked Solo/Duo games and records **all 10 players** of every game (each game is counted once). It keeps only running totals per patch (games and wins for every item, item order, boots, rune page, spells, starting items and skill order), so the numbers keep growing without storing individual games. Every option shows its win rate, how many games picked it and its pick share; the recommendation is the option with the best smoothed win rate among options picked often enough. Stats are shown from 50 games and marked *low confidence* under 200; until then the page shows Riot's recommendation.
- **Long guides**: 250+ words each for early, mid and late game, for every champion and lane, built from the lane, the champion's archetype and traits, its own abilities, its current build and its matchups.
- **Always current patch**: the patch number comes from Data Dragon, and runes, summoner spells and item sets come live from Riot's own in-client recommendations (via [CommunityDragon](https://www.communitydragon.org/)). Items Riot has removed are filtered out. Champions without a Riot item set fall back to a curated build made only of current items.
- Links to live win-rate builds on u.gg, op.gg, Lolalytics and DPM.lol.
- Search any **item** to see its stats, gold cost, recipe (builds from and into) and which champions build it.

### 3. 🔎 Players & 🔮 Magic 8-Ball
- **Player search** by Riot ID (`Name#TAG`) and region, with one-click links to **DPM.lol**, op.gg, u.gg, League of Graphs and Porofessor. DPM.lol has no public API and is behind Cloudflare, so the site links to it instead of reading from it.
- **Match history** (when the Riot proxy is set up, see below): rank, most-played champion (whose cat becomes your mascot), champion icons with their kitty, items, badges (MVP, multikills, first blood, solo kills, won lane…), an objective scoreboard (dragons with their element, voidgrubs, herald, baron, towers, inhibitors), a gold-lead chart over time, "you had a lead and lost it at minute X" moments and a kitty score from 0 to 100 for every player, with **MVP** (best on the winning team) and **ACE** (best on the losing team).
- **What to work on**: mistakes found in each game, like early deaths, deaths right before the enemy took an objective, dying with unspent gold, overextending, losing a lane lead, low farm or vision, no Control Wards. Plus what went well.
- **You vs your rank**: CS/min, CS at 10, gold/min, damage/min, damage share, kill participation, KDA, deaths, vision and control wards compared with the average player of the same rank **and role**, for your recent games and for each single game.
- **Playstyle tags** like *Aggressive jungler*, *Passive laner*, *Invader*, *Roamer*, *Farmer*, *Vision master*, *Splitpusher*, *Late game player*…, worked out from Riot's match data.
- **Demo mode** shows all of this with sample data when there's no API key.
- **Magic 8-Ball** tab: 44 rude, trolling predictions (win, lose, int, feed, or ???), told by a random cat or your **main**.

## 🎨 Features
- A hand-styled SVG cat for each of the 170+ champions, dressed like the champion: fur, hair, outfit colours, eye colour, headwear, face details, wings/tails/auras and signature weapon (Ahri's nine tails, Jinx's blue braids and gun, Thresh's hood and lantern, Garen's sword and armour…). The look specs live in `js/cat-looks.js`.
- Yuumi's splash art in the hero and her portrait as the logo.
- Nav bar with cat icons, violet and wine colour palette, and a **light/dark mode** toggle that is saved in your browser.
- Fully responsive for PC and mobile, with short, smooth animations that respect `prefers-reduced-motion`.
- Your draft, players, theme and main are saved in `localStorage`.

## 🛠️ Tech
- Plain **HTML + React 18 + TailwindCSS**. There is **no build step, no server and no npm install**.
- JSX-like templates use [htm](https://github.com/developit/htm). React, htm and Tailwind's browser build are vendored in `/vendor`, so the site doesn't depend on any third-party JS CDN.
- Live champion, item and rune data and images come from Riot's public **[Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)** CDN. The site always uses the latest patch, and new champions show up automatically.
- Runes, spells, item sets and playstyle data are loaded live from CommunityDragon (Riot's game files) in `js/live.js`.
- Roles, archetypes, fallback builds, counters and synergies are hand-curated plus heuristics, in `js/data.js`. Win chance is a fun estimate from those, **not live ranked statistics**.
- The **only** server-side code is an optional tiny proxy for the Riot API (`server/riot-core.mjs`), because a Riot API key must never be shipped to the browser. Without it, everything else still works.

```
index.html          entry point (loads everything)
css/styles.css      background, animations
js/data.js          Data Dragon loader + curated roles/builds/runes/counters/synergies
js/engine.js        draft scoring, suggestions, bravery, team shuffler
js/cat-looks.js     per-champion cat look specs
js/cats.js          the SVG cat renderer + nav icons
js/icons.js         the SVG icon set (no emoji anywhere)
js/live.js          live Riot runes/spells/item sets from CommunityDragon
js/builds.js        win-rate build stats client
js/guide.js         early/mid/late guide writer
js/players.js       Riot API client, match scoring, timeline analysis, demo data
js/ui.js            shared components (cards, buttons, champion picker…)
js/page-*.js        the pages
js/app.js           nav, theme, router (hash-based), mascot
server/riot-core.mjs        Riot API proxy (optional)
server/builds-core.mjs      build crawler + win-rate recommendations
netlify/functions/crawl.mjs scheduled crawler (Netlify)
netlify/functions/builds.mjs /api/builds
netlify/functions/riot.mjs  Netlify wrapper → /api/riot
api/riot.mjs                Vercel wrapper → /api/riot
vendor/             React, ReactDOM, htm, Tailwind browser build
```

## 🚀 Run & deploy
**Locally:** open `index.html` directly, or serve the folder:
```bash
python3 -m http.server 8000
```

**GitHub Pages:** go to Settings → Pages → *Deploy from a branch* → `main` / `(root)`. The `.nojekyll` file is already included.

**Netlify:** "Add new site" → import the repo. `netlify.toml` publishes the root with no build command. You can also drag and drop the folder.

**Vercel:** "Add New Project" → import the repo → framework preset *Other*. `vercel.json` needs no build.

### 🔑 Enable live match history (Netlify / Vercel)
1. Get a key at [developer.riotgames.com](https://developer.riotgames.com/). A development key expires every 24 h; apply for a **Personal API Key** for one that doesn't.
2. Add it as an environment variable named `RIOT_API_KEY`:
   - Netlify: Site configuration → Environment variables.
   - Vercel: Project → Settings → Environment Variables.
3. Redeploy. The Players page now loads real profiles and matches, and the build crawler (`netlify/functions/crawl.mjs`, every 3 minutes) starts collecting games into Netlify Blobs. Check its progress at `/api/builds?op=status`.
   - Optional: `CRAWL_PLATFORMS` (default `euw1,kr,na1`) and `CRAWL_SEEDS` (players per region per run, default 2).
   - Each run takes one rank group and about 60 requests per region (two seed players, their new games and every third game's timeline). The crawler uses about a third of a development key's rate limit, leaving the rest for player searches. A development key expires every 24 h, and the crawler stops until you paste a new one.

GitHub Pages can't run functions, so there the Players page offers the DPM.lol / op.gg links and demo mode only.

The site uses hash routing (`#/draft`, `#/wiki/champion/Ahri`, `#/players`, `#/oracle`), so it needs no rewrite rules on any host.

## ⚖️ Legal
LoL Cats isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and League of Legends are trademarks or registered trademarks of Riot Games, Inc.

Code: MIT, see [LICENSE](LICENSE).
