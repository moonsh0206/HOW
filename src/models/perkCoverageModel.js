// Audit the published perk roster against the reviewed mapping, not a
// release-specific hero/perk count. Historical fixtures are audited separately.
export function validatePerkCoverage(mapping, japaneseNames, frames, activeHeroKeys=null) {
  const heroes = mapping?.heroes;
  if (!heroes || typeof heroes !== 'object' || Array.isArray(heroes) || !frames || !(frames instanceof Map))
    throw new Error('Invalid perk coverage input');
  const expectedHeroes = Object.keys(heroes);
  if (activeHeroKeys && (new Set(activeHeroKeys).size !== activeHeroKeys.length ||
      activeHeroKeys.length !== expectedHeroes.length || activeHeroKeys.some(key => !Object.hasOwn(heroes,key))))
    throw new Error('Active hero registry and perk mapping differ');
  if (new Set(expectedHeroes).size !== expectedHeroes.length || frames.size !== expectedHeroes.length ||
      expectedHeroes.some(key => !frames.has(key)) || [...frames.keys()].some(key => !Object.hasOwn(heroes, key)))
    throw new Error('Perk archive hero IDs do not match the active mapping');
  const expectedKeys = new Set();
  for (const [heroKey, hero] of Object.entries(heroes)) {
    if (!Array.isArray(hero.perks) || !hero.perks.length) throw new Error(`Missing perk mapping: ${heroKey}`);
    const mappedIds = new Set();
    for (const perk of hero.perks) {
      const id = `${perk.tier}:${perk.providerPerkId}`;
      if (!['minor','major'].includes(perk.tier) || typeof perk.providerPerkId !== 'string' ||
          perk.perkKey !== `${heroKey}:${perk.providerPerkId}` || mappedIds.has(id) || expectedKeys.has(perk.perkKey))
        throw new Error(`Duplicate or invalid perk mapping: ${heroKey}/${id}`);
      mappedIds.add(id);
      expectedKeys.add(perk.perkKey);
      const ja = japaneseNames?.entries?.[perk.perkKey];
      if (!ja || ja.heroKey !== heroKey || ja.tier !== perk.tier || ja.icon !== perk.icon || !ja.name?.trim())
        throw new Error(`Missing or mismatched Japanese perk identity: ${perk.perkKey}`);
    }
    const frame = frames.get(heroKey), actual = frame?.entries;
    if (!Array.isArray(actual) || actual.length !== hero.perks.length) throw new Error(`Missing perk statistics: ${heroKey}`);
    const actualIds = actual.map(entry => `${entry.tier}:${entry.providerPerkId}`);
    if (new Set(actualIds).size !== mappedIds.size || actualIds.some(id => !mappedIds.has(id)))
      throw new Error(`Unmapped or duplicate perk statistics: ${heroKey}`);
  }
  const retired = new Set(mapping.retiredPerkKeys ?? []);
  if (retired.size !== (mapping.retiredPerkKeys?.length ?? 0) || [...retired].some(key => expectedKeys.has(key)))
    throw new Error('Invalid retired perk identity registry');
  if (Object.keys(japaneseNames.entries).length !== expectedKeys.size + retired.size ||
      Object.keys(japaneseNames.entries).some(key => !expectedKeys.has(key) && !retired.has(key)) ||
      [...retired].some(key => !japaneseNames.entries[key]))
    throw new Error('Japanese perk registry contains stale or extra IDs');
  return {heroes: expectedHeroes.length, perks: expectedKeys.size};
}
