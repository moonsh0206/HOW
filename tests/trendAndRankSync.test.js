import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, writeFile, readFile, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {syncDevRanks} from '../scripts/sync-dev-ranks.js';
import {hotTrend} from '../src/domain/hotTrend.js';
import {recentTrendChanges} from '../src/domain/recentTrendChanges.js';

const filters={platform:'pc',region:'asia',gamemode:'competitive',division:'diamond',map:'all'};
const before={source:'OverFast API',filters,collectedAt:'2026-12-04T01:00:00Z',records:[{hero:'ana',pickRate:4,winRate:50}]};
const current={source:'OverFast API',filters,fetchedAt:'2026-12-06T01:00:00Z'};
test('HOT joint stages use observed changes and preserve independent recent-change fallback',()=>{
 for(const [pick,win,stage] of [[1,.5,'A'],[.3,.2,'B'],[.1,.1,'C'],[.09,1,undefined],[1,0,undefined]]){
  const heroes=[{key:'ana',statistics:{hero:'ana',pickRate:4+pick,winRate:50+win}}];
  const result=hotTrend(heroes,current,before);
  assert.equal(result.heroes[0]?.trendStage,stage);
  if(stage)assert(Math.abs(result.heroes[0].hotScore-100*(win/(win+.5))**.6*(pick/(pick+1))**.4)<1e-8);
  else assert.equal(recentTrendChanges(heroes,current,before).length,1);
  assert.equal(hotTrend(heroes,current,{...before,stale:true}).available,false);
 }
});

test('a full snapshot fallback observes the same roster and season boundaries as daily observations',()=>{
 const newRoster={...current,records:[...before.records,{hero:'hudson',winRate:50,pickRate:2}]};
 for(const lightweight of [true,false]){
  assert.equal(hotTrend([],newRoster,{...before,lightweight}).available,false);
 }
 assert.equal(hotTrend([],{...current,seasonId:'b'},{...before,seasonId:'a'}).available,false);
});

test('explicit rank sync retains valid bytes on failure, backs up a replacement and ignores an older publication',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'how-rank-sync-'));
 try{
  const file=join(dir,'current.json'),original={schemaVersion:1,cohorts:[],generatedAt:'2026-12-04T01:00:00Z'};
  await writeFile(file,JSON.stringify(original));
  async function sync(response){return syncDevRanks({file,backupRoot:dir,fetcher:async url=>{assert.match(String(url),/data\/ranks\/current\.json$/);return response;}});}
  for(const response of [new Response(null,{status:503}),Response.json({bad:true})]){
   assert.equal((await sync(response)).status,'offline');assert.equal(await readFile(file,'utf8'),JSON.stringify(original));
  }
  const newer={...original,generatedAt:'2026-12-05T01:00:00Z'};
  const updated=await sync(Response.json(newer));assert.equal(updated.status,'updated');assert.equal(await readFile(updated.backup,'utf8'),JSON.stringify(original));
  assert.equal((await sync(Response.json(original))).updated,false);assert.deepEqual(JSON.parse(await readFile(file)),newer);
 }finally{await rm(dir,{recursive:true,force:true});}
});
