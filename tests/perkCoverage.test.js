import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalizePerkArchive} from '../src/models/perkArchiveModel.js';
import {validatePerkCoverage} from '../src/models/perkCoverageModel.js';
import mappings from '../src/data/perkMappings.json' with {type:'json'};
import names from '../src/data/perkNamesJa.json' with {type:'json'};
import subroles from '../src/data/subroles.json' with {type:'json'};

const archive=JSON.parse(await readFile(new URL('../public/data/perks/overlooker-perks.json',import.meta.url),'utf8'));
const frames=normalizePerkArchive(archive).frames;
const activeHeroKeys=[...new Set([...Object.keys(subroles.heroes),'hudson'])];
const copy=value=>structuredClone(value);

test('published perk coverage derives its hero and perk totals from the mapping',()=>{
 const result=validatePerkCoverage(mappings,names,frames,activeHeroKeys);
 assert.equal(result.heroes,Object.keys(mappings.heroes).length);
 assert.equal(result.perks,Object.values(mappings.heroes).reduce((sum,hero)=>sum+hero.perks.length,0));
});

test('a new verified hero does not require updating a hard-coded count',()=>{
 const mapping=copy(mappings),ja=copy(names),expanded=new Map(frames);
 mapping.heroes.future={...copy(mapping.heroes.hudson),perks:mapping.heroes.hudson.perks.map(perk=>({...perk,perkKey:`future:${perk.providerPerkId}`}))};
 for(const perk of mapping.heroes.future.perks)ja.entries[perk.perkKey]={...ja.entries[`hudson:${perk.providerPerkId}`],heroKey:'future'};
 expanded.set('future',{...copy(frames.get('hudson')),heroKey:'future',entries:frames.get('hudson').entries.map(entry=>({...entry,heroKey:'future',perkKey:`future:${entry.providerPerkId}`}))});
 assert.equal(validatePerkCoverage(mapping,ja,expanded,[...activeHeroKeys,'future']).heroes,Object.keys(mapping.heroes).length);
 expanded.delete('future');assert.throws(()=>validatePerkCoverage(mapping,ja,expanded),/hero IDs/);
});

test('missing, duplicate and mismatched identities fail coverage validation',()=>{
 const missing=new Map(frames);missing.delete('hudson');assert.throws(()=>validatePerkCoverage(mappings,names,missing),/hero IDs/);
 assert.throws(()=>validatePerkCoverage(mappings,names,frames,activeHeroKeys.filter(key=>key!=='hudson')),/Active hero registry/);
 const extra=new Map(frames);extra.set('unknown',frames.get('hudson'));assert.throws(()=>validatePerkCoverage(mappings,names,extra),/hero IDs/);
 const duplicate=new Map(frames),hudson=copy(frames.get('hudson'));hudson.entries[1].providerPerkId=hudson.entries[0].providerPerkId;duplicate.set('hudson',hudson);
 assert.throws(()=>validatePerkCoverage(mappings,names,duplicate),/duplicate perk statistics/);
 const wrongName=copy(names);wrongName.entries['hudson:wiretap'].heroKey='ana';assert.throws(()=>validatePerkCoverage(mappings,wrongName,frames),/Japanese perk identity/);
 const wrongMapping=copy(mappings);wrongMapping.heroes.hudson.perks[1].providerPerkId=wrongMapping.heroes.hudson.perks[0].providerPerkId;
 assert.throws(()=>validatePerkCoverage(wrongMapping,names,frames),/Duplicate or invalid perk mapping/);
});
