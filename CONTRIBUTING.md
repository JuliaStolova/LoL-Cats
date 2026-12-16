# Contributing

Thanks for helping! This project is meant to be friendly for junior and mid-level developers. If something here is unclear, that's a bug in the docs: open an issue.

## Workflow

1. Create a branch from `main`: `git switch -c feature/short-name`.
2. Make your change. Keep pull requests small, one topic each.
3. Run `npm run check` (types, lint, tests).
4. Open a pull request. Describe **what** changed and **why**, and add a screenshot for UI changes.
5. CI (`.github/workflows/ci.yml`) runs the same checks plus a production build.

## Code style

- **Prettier** formats the code (`npm run format`), **ESLint** catches mistakes (`npm run lint`). Don't fight them.
- **TypeScript strict mode.** Avoid `any`; if you really need an escape hatch, use `unknown` and narrow it.
- **Names say what things are:** `matchSummary`, not `ms`; `loadBenchmarks()`, not `getData()`.
- **Comments explain _why_,** not what. Every exported function gets a one-line `/** … */` comment.
- **Small components.** If a component goes past ~200 lines, split it.
- **Tailwind classes** go straight in `className`. Shared colours live in `@theme` in `src/app/globals.css` (`violet-*` and `wine-*`). Always add `dark:` variants.
- **No emojis as icons.** Use `<Icon name="…" />` (`src/components/ui/Icon.tsx`); add new SVG icons there.
- **Accessibility:** buttons are `<button>`, links are `<a>`/`<Link>`, images have `alt`, icon-only buttons have `aria-label`.

## Where does my code go?

| You're adding…                           | Put it in                                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| A new page                               | `src/app/<route>/page.tsx` (server component, exports `metadata`) + a client component in `src/components/<page>/` |
| A reusable UI piece                      | `src/components/ui/`                                                                                               |
| Logic with no UI (calculations, parsing) | `src/lib/<topic>/`, with a test in `tests/`                                                                        |
| Anything that uses the Riot API key      | `src/server/` + a route in `src/app/api/`                                                                          |
| A new type for Riot data                 | `src/lib/riot/types.ts`                                                                                            |

## Recipes

### Add a page

```tsx
// src/app/tier-list/page.tsx
import type { Metadata } from 'next';
import { TierListPage } from '@/components/tier-list/TierListPage';

export const metadata: Metadata = { title: 'Tier list' };

export default function Page() {
  return <TierListPage />;
}
```

```tsx
// src/components/tier-list/TierListPage.tsx
'use client';

import { Hero } from '@/components/layout/Hero';
import { useGameData } from '@/components/providers/GameDataProvider';

export function TierListPage() {
  const { champions } = useGameData();
  return <Hero eyebrow="Page 4" title="Tier list" text={`${champions.length} champions`} />;
}
```

Then add it to `PAGES` in `src/components/layout/Nav.tsx`.

### Add a "What to work on" rule

1. Open `src/lib/match-analysis/mistakes.ts`.
2. Put any threshold in a named, exported constant at the top.
3. Add the rule with `add(bad, { icon, title, detail, sources: [...] })`. If it compares with the rank average, read it from `b` (it's `null` when there's no measured benchmark) and set `usesBenchmark: true`.
4. Every rule needs at least one source. Add new ones to `src/lib/match-analysis/sources.ts`, and only cite a page for something it really says.
5. Add a test to `tests/mistakes.test.ts` and a row to `docs/analytics-methodology.md`.

### Write a test

Tests live in `tests/` and use [Vitest](https://vitest.dev/). `tests/fixtures.ts` builds fake Riot matches, so you only write the fields you care about:

```ts
import { expect, it } from 'vitest';
import { summarizeMatch } from '@/lib/match-analysis/summarize';
import { emptyGameData, match } from './fixtures';

it('counts kills', () => {
  const m = match({ 1: { kills: 12 } }); // participant 1 = blue top laner
  expect(summarizeMatch(emptyGameData(), m, 'p1', {}).k).toBe(12);
});
```

Run one file while you work: `npx vitest tests/mistakes.test.ts`.

## Things to never do

- Commit `.env.local` or an API key, or read `RIOT_API_KEY` outside `src/server/` / `src/app/api/`.
- Scrape sites that block bots (DPM.lol, op.gg, u.gg…). Link to them instead.
- Present guesses as statistics. If a number is estimated, the UI must say so.
