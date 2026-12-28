import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { COUNTER_RELATIONS } from '../src/data/counters.js';
import { COUNTER_HERO_KEYS } from '../src/data/counters/roster.js';
import { normalizeCounters } from '../src/models/counterModel.js';
import {validateCounterDb} from '../src/models/counterDbModel.js';
import counterDb from '../src/data/counterDbV02.json' with {type:'json'};
import officialNotes from '../public/data/patches/notes.json' with {type:'json'};
const roster = JSON.parse(await readFile(new URL('../docs/research/phase3/hero-roster.json', import.meta.url), 'utf8')).heroes;
assert.deepEqual([...COUNTER_HERO_KEYS].sort(), roster.map(h => h.key).sort(), 'Counter roster differs from captured HOW roster');
const rows = normalizeCounters(COUNTER_RELATIONS);
assert.equal(new Set(rows.map(r => `${r.heroKey}:${r.counterHeroKey}`)).size, rows.length);
for (const row of rows) {
  assert.equal(row.mode, '5v5'); assert.equal(row.relationType, 'counteredBy');
  assert(row.sourceUrls.includes(row.sourceUrl));
  assert(!('winRate' in row) && !('confidence' in row), 'Do not turn manual judgments into measured statistics');
  if (row.evidenceStatus === 'conflicting') assert(row.conflicts.length >= 2);
}
const counts = { reviewedHeroes: roster.length, populatedHeroes: new Set(rows.map(r => r.heroKey)).size, relations: rows.length, conflicts: rows.filter(r => r.evidenceStatus === 'conflicting').length };
const active=[...roster,...(officialNotes.heroRegistry??[]).map(hero=>({key:hero.key,role:hero.role}))];
const current=validateCounterDb(counterDb,active);
assert.equal(current.relations, current.priority+current.conditional);
console.log(`Counter databases verified: current=${JSON.stringify(current)}, legacy=${JSON.stringify(counts)}`);
