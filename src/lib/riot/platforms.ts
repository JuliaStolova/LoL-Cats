/**
 * Riot "platforms" (servers) and the regional route their match history lives on.
 * https://developer.riotgames.com/docs/lol#routing-values
 */
export const PLATFORM_ROUTE = {
  br1: 'americas',
  la1: 'americas',
  la2: 'americas',
  na1: 'americas',
  eun1: 'europe',
  euw1: 'europe',
  tr1: 'europe',
  ru: 'europe',
  me1: 'europe',
  jp1: 'asia',
  kr: 'asia',
  oc1: 'sea',
  ph2: 'sea',
  sg2: 'sea',
  th2: 'sea',
  tw2: 'sea',
  vn2: 'sea',
} as const;

export type Platform = keyof typeof PLATFORM_ROUTE;
export type RegionalRoute = (typeof PLATFORM_ROUTE)[Platform];

export const isPlatform = (x: string): x is Platform => x in PLATFORM_ROUTE;

/** [platform, short name for the dropdown, slug used by op.gg / DPM.lol URLs] */
export const REGIONS: [Platform, string, string][] = [
  ['euw1', 'EUW', 'euw'],
  ['eun1', 'EUNE', 'eune'],
  ['na1', 'NA', 'na'],
  ['kr', 'KR', 'kr'],
  ['br1', 'BR', 'br'],
  ['la1', 'LAN', 'lan'],
  ['la2', 'LAS', 'las'],
  ['oc1', 'OCE', 'oce'],
  ['tr1', 'TR', 'tr'],
  ['ru', 'RU', 'ru'],
  ['jp1', 'JP', 'jp'],
  ['me1', 'ME', 'me'],
  ['sg2', 'SEA', 'sg'],
  ['tw2', 'TW', 'tw'],
  ['vn2', 'VN', 'vn'],
  ['ph2', 'PH', 'ph'],
  ['th2', 'TH', 'th'],
];
