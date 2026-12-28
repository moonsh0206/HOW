import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {deriveRoleMeans} from '../scripts/derive-role-means.js';
import {normalizeRoleMeanArchive,ROLE_MEAN_VERSION} from '../src/models/roleMeanModel.js';

test('new daily grades persist in the long role archive without rewriting earlier observations',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'how-role-daily-'));
 try{
  const output=path.join(root,'role-means.json'),dailyFile=path.join(root,'ranks.json');
  const first=await deriveRoleMeans({output,apply:true});
  const roster={tank:['tank-fixture'],damage:['damage-fixture'],support:['support-fixture']};
  const make=(division,time)=>({id:`${division}|${time}`,date:'2026-12-24',collectedAt:time,filters:{platform:'pc',gamemode:'competitive',region:'asia',division,map:'all'},rosterId:'fixture',aggregateVersion:ROLE_MEAN_VERSION,roles:Object.fromEntries(['tank','damage','support'].map(role=>[role,{value:49,count:1,targetCount:1,excludedCount:0}]))});
  await fs.writeFile(dailyFile,JSON.stringify({daily:{rosters:{fixture:roster},means:[make('bronze','2026-12-23T16:00:00Z'),make('bronze_plus','2026-12-23T16:00:01Z')]}}));
  const next=await deriveRoleMeans({output,dailyFile,apply:true});
  assert.equal(next.observations,first.observations+2);
  assert.deepEqual(next.archive.observations.slice(0,first.observations),first.archive.observations);
  assert.deepEqual(next.archive.observations.filter(row=>row.date==='2026-12-24').map(row=>row.filters.division),['bronze','bronze_plus']);
  assert.equal((await deriveRoleMeans({output,dailyFile,apply:true})).changed,false);
  const corrupt=structuredClone(next.archive);corrupt.observations.at(-1).observationRoster.damage=['tank-fixture'];
  assert.throws(()=>normalizeRoleMeanArchive(corrupt),/Duplicate role member/);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
