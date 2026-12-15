# 🐱 LoL Cats

**Every League of Legends champion, reimagined as a cute cat.** A static fan site with a draft helper, a champion & item wiki, and a rude magic 8-ball kitty.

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
- Search any **champion** to see the recommended build (starter, boots, core, situational), runes, summoner spells, an early/mid/late game plan, Riot's tips, abilities, counters, good matchups and synergies.
- Search any **item** to see its stats, gold cost, recipe (builds from and into) and which champions build it.

### 3. 🔮 Magic 8-Ball Kitty
Reading real match history needs a Riot API key, and that key has to stay secret on a server. A static site can't do that, and DPM.lol / op.gg don't offer a public API. So this page is a **magic 8-ball** with 44 rude, trolling predictions (win, lose, int, feed, or ???), told by a random champion cat or by your **main**. When you set a main, that cat becomes the mascot that follows you around the whole site.

## 🎨 Features
- A procedurally drawn cat for each of the 170+ champions. Fur is seeded from the champion, the hat comes from its class (wizard hat, helmet, headband, mask, cap, flower crown), eye colour shows its damage type, and the champion's portrait hangs on the collar. Yuumi gets her book.
- Yuumi's splash art in the hero and her portrait as the logo.
- Nav bar with cat icons, violet and wine colour palette, and a **light/dark mode** toggle that is saved in your browser.
- Fully responsive for PC and mobile, with short, smooth animations that respect `prefers-reduced-motion`.
- Your draft, players, theme and main are saved in `localStorage`.

## 🛠️ Tech
- Plain **HTML + React 18 + TailwindCSS**. There is **no build step, no server and no npm install**.
- JSX-like templates use [htm](https://github.com/developit/htm). React, htm and Tailwind's browser build are vendored in `/vendor`, so the site doesn't depend on any third-party JS CDN.
- Live champion, item and rune data and images come from Riot's public **[Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)** CDN. The site always uses the latest patch, and new champions show up automatically.
- Roles, archetypes, builds, counters and synergies are hand-curated plus heuristics, in `js/data.js`. Win chance is a fun estimate from those, **not live ranked statistics**.

```
index.html          entry point (loads everything)
css/styles.css      background, animations
js/data.js          Data Dragon loader + curated roles/builds/runes/counters/synergies
js/engine.js        draft scoring, suggestions, bravery, team shuffler
js/cats.js          the SVG cat generator + nav icons
js/ui.js            shared components (cards, buttons, champion picker…)
js/page-*.js        the three pages
js/app.js           nav, theme, router (hash-based), mascot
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

The site uses hash routing (`#/draft`, `#/wiki/champion/Ahri`, `#/oracle`), so it needs no rewrite rules on any host.

## ⚖️ Legal
LoL Cats isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and League of Legends are trademarks or registered trademarks of Riot Games, Inc.

Code: MIT, see [LICENSE](LICENSE).
