/**
 * Where the match-analysis rules come from.
 *
 * Two kinds of evidence are used (see docs/analytics-methodology.md):
 *  - DATA: numbers measured by LoL Cats itself from real ranked games through Riot's official API
 *    (the crawler). Riot does not publish averages per rank, so we measure them.
 *  - COACHING: published coaching guides and official documentation that explain WHY a habit
 *    matters. They justify the rule; the threshold comes from the measured data.
 *
 * Every rule in mistakes.ts / playstyle.ts points at one or more ids from this list, and the UI
 * shows them as "Why?" links. Only list a source for a claim it actually makes.
 */
export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  kind: 'official' | 'coaching' | 'data';
}

export const SOURCES = {
  riotMatchApi: {
    id: 'riotMatchApi',
    title: 'MATCH-V5 API reference',
    publisher: 'Riot Games Developer Portal',
    url: 'https://developer.riotgames.com/apis#match-v5',
    kind: 'official',
  },
  measured: {
    id: 'measured',
    title: 'Rank averages measured from ranked Solo/Duo games',
    publisher: 'LoL Cats crawler (Riot API data)',
    url: '/api/builds?op=bench&group=ALL',
    kind: 'data',
  },
  bounties: {
    id: 'bounties',
    title: 'Champion gold bounties (kill and shutdown gold)',
    publisher: 'League of Legends Wiki',
    url: 'https://wiki.leagueoflegends.com/en-us/Champion_gold_bounties',
    kind: 'official',
  },
  deathsAnalysis: {
    id: 'deathsAnalysis',
    title: 'An In-Depth Analysis of Deaths in League of Legends',
    publisher: 'Dignitas',
    url: 'https://dignitas.gg/articles/an-in-depth-analysis-of-deaths-in-league-of-legends',
    kind: 'coaching',
  },
  baronSafely: {
    id: 'baronSafely',
    title: 'How to Secure the Baron Buff Safely',
    publisher: 'Mobalytics',
    url: 'https://mobalytics.gg/blog/lol-5-tips-to-secure-the-baron-safely-in-league-of-legends/',
    kind: 'coaching',
  },
  timers: {
    id: 'timers',
    title: 'The importance of keeping and maintaining timers',
    publisher: 'Dignitas',
    url: 'https://dignitas.gg/articles/blogs/League-of-Legends/6991/the-importance-of-keeping-and-maintaining-timers-in-league-of-legends',
    kind: 'coaching',
  },
  recallTimers: {
    id: 'recallTimers',
    title: 'When to Recall in LoL',
    publisher: 'Mobalytics',
    url: 'https://mobalytics.gg/lol/guides/5-best-recall-timers',
    kind: 'coaching',
  },
  spendLead: {
    id: 'spendLead',
    title: 'Cruising to Victory: How to Transition Leads into Wins',
    publisher: 'Dignitas',
    url: 'https://dignitas.gg/articles/cruising-to-victory-how-to-transition-leads-into-wins-in-league-of-legends',
    kind: 'coaching',
  },
  junglerTracking: {
    id: 'junglerTracking',
    title: 'How to Track the Enemy Jungler',
    publisher: 'Mobalytics',
    url: 'https://mobalytics.gg/lol/guides/jungler-tracking',
    kind: 'coaching',
  },
  junglePressure: {
    id: 'junglePressure',
    title: "Camp'd: Dealing with Jungle Pressure in the Toplane",
    publisher: 'Dignitas',
    url: 'https://dignitas.gg/articles/blogs/League-of-Legends/8100/campd-dealing-with-jungle-pressure-in-the-toplane',
    kind: 'coaching',
  },
  csMatters: {
    id: 'csMatters',
    title: "Why KDA Doesn't Matter – An Analysis of Creep Score",
    publisher: 'Dignitas',
    url: 'https://dignitas.gg/articles/why-kda-doesn-t-matter-an-analysis-of-creep-score-and-why-it-s-so-important',
    kind: 'coaching',
  },
  csBetter: {
    id: 'csBetter',
    title: 'How to CS Better in League of Legends',
    publisher: 'WeCoach',
    url: 'https://wecoach.gg/blog/article/how-to-cs-better-in-league-of-legends',
    kind: 'coaching',
  },
  wardingGuide: {
    id: 'wardingGuide',
    title: 'Vision Control: Step by Step Warding Guide',
    publisher: 'Mobalytics',
    url: 'https://mobalytics.gg/lol/guides/warding-guide',
    kind: 'coaching',
  },
  visionScore: {
    id: 'visionScore',
    title: 'Vision Score in LoL: Formula, Modifiers, and Honest Benchmarks',
    publisher: 'LoL Theory',
    url: 'https://blog.loltheory.gg/vision-score-lol/',
    kind: 'coaching',
  },
  supportBasics: {
    id: 'supportBasics',
    title: 'How to Play Support in League of Legends',
    publisher: 'WeCoach',
    url: 'https://wecoach.gg/blog/article/how-to-play-support-in-league-of-legends',
    kind: 'coaching',
  },
  stopThrowing: {
    id: 'stopThrowing',
    title: 'How To Stop Throwing League Games',
    publisher: 'Dignitas',
    url: 'https://dignitas.gg/articles/how-to-stop-throwing-league-games',
    kind: 'coaching',
  },
  varianceAhead: {
    id: 'varianceAhead',
    title: 'On Minimizing Variance When Ahead',
    publisher: 'Dignitas',
    url: 'https://dignitas.gg/articles/blogs/League-of-Legends/9059/on-minimizing-variance-when-ahead',
    kind: 'coaching',
  },
  teamfighting: {
    id: 'teamfighting',
    title: 'Everything You Need to Know About Team Comps and Teamfighting',
    publisher: 'Mobalytics',
    url: 'https://mobalytics.gg/lol/guides/everything-you-need-to-know-about-team-comps-and-teamfighting',
    kind: 'coaching',
  },
  performanceStats: {
    id: 'performanceStats',
    title: 'How to Measure the Best Stats for Performance',
    publisher: 'Dignitas',
    url: 'https://dignitas.gg/articles/how-to-measure-the-best-stats-for-performance-in-league-of-legends',
    kind: 'coaching',
  },
} satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;
export const source = (id: SourceId): Source => SOURCES[id];
