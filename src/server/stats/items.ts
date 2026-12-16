/** Item facts the crawler needs: which item ids are boots and which are finished items. */
const DDRAGON = 'https://ddragon.leagueoflegends.com';

export interface ItemFacts {
  version: string;
  boots: Set<number>;
  finished: Set<number>;
}

interface RawItem {
  maps?: Record<string, boolean>;
  gold?: { purchasable?: boolean; total?: number };
  tags?: string[];
  depth?: number;
  into?: string[];
  requiredChampion?: string;
}

/** Decides boots / finished from Data Dragon's item.json. Exported for tests. */
export function classifyItems(version: string, data: Record<string, RawItem>): ItemFacts {
  const boots = new Set<number>();
  const finished = new Set<number>();
  for (const [id, it] of Object.entries(data)) {
    if (!it.maps?.['11'] || it.gold?.purchasable === false) continue; // Summoner's Rift, buyable
    const tags = it.tags ?? [];
    if (tags.includes('Boots') && (it.depth ?? 1) >= 2) boots.add(Number(id));
    else if (!it.into?.length && (it.gold?.total ?? 0) >= 2000 && !tags.includes('Consumable') && !it.requiredChampion)
      finished.add(Number(id));
  }
  return { version, boots, finished };
}

let cached: Promise<ItemFacts> | null = null;

export function loadItemFacts(): Promise<ItemFacts> {
  cached ??= (async () => {
    const versions = (await (await fetch(`${DDRAGON}/api/versions.json`)).json()) as string[];
    const items = (await (await fetch(`${DDRAGON}/cdn/${versions[0]}/data/en_US/item.json`)).json()) as {
      data: Record<string, RawItem>;
    };
    return classifyItems(versions[0], items.data);
  })().catch((e) => {
    cached = null; // try again next time
    throw e;
  });
  return cached;
}
