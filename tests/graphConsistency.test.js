import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {JSDOM} from 'jsdom';
import {syncGraphData} from '../scripts/sync-graph-data.js';
import {readGraphBundle} from '../scripts/lib/graphArchive.js';
import {appendDailyBatch,emptyDailyLight} from '../src/models/dailyLightModel.js';
import {collectDailyV3} from '../scripts/lib/dailyCollectionV3.js';
import {createStatisticsService} from '../src/services/statisticsService.js';
import {createRoleMeanService} from '../src/services/roleMeanService.js';
import {DEFAULT_FILTERS} from '../src/models/statisticsModel.js';
import {heroPatchCardState} from '../src/models/officialPatchModel.js';
import {renderHeroPatch} from '../src/views/heroPatchView.js';
import {setLanguage,t} from '../src/i18n/i18n.js';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8')),empty=()=>({schemaVersion:1,generatedAt:null,cohorts:[]});
const heroes=['tank','damage','support'].flatMap(role=>Array.from({length:5},(_,i)=>({key:role+'-'+i,role,name:role+i})));
const at=Date.parse('2026-12-07T01:00:00Z');
function service(){let calls=0;return {get calls(){return calls;},api:createStatisticsService({now:()=>at,fetcher:async url=>{calls++;const d=new URL(url).searchParams.get('competitive_division'),win={diamond:50,master:52,grandmaster:54}[d];return new Response(JSON.stringify(heroes.map(h=>({hero:h.key,winrate:win,pickrate:10,banrate:2}))));}})};}
test('same three real responses preserve five grade series with equal-rank means, no extra API calls and no region cloning',async()=>{
 const s=service(),r=await collectDailyV3({service:s.api,heroes,previous:empty(),now:()=>at});assert.equal(s.calls,3);assert.equal(r.archive.daily.frames.length,5);assert.equal(r.archive.daily.means.length,5);assert.equal(r.archive.cohorts.length,1);
 const history=createRoleMeanService({now:()=>at,dailyService:{get:async()=>r.archive},fetcher:async()=>({ok:false})});
 for(const [division,value]of Object.entries({diamond:50,master:52,grandmaster:54,diamond_plus:52,master_plus:53})){for(const days of [7,30]){const h=await history.getHistory({...DEFAULT_FILTERS,division},{heroes,days});assert(h.series.every(s=>s.points.length===1&&s.points[0].value===value));}}
 assert((await history.getHistory({...DEFAULT_FILTERS,division:'gold'},{heroes})).series.every(s=>s.points.length===0));assert((await history.getHistory({...DEFAULT_FILTERS,region:'europe'},{heroes})).series.every(s=>s.points.length===0));
 assert.equal((await collectDailyV3({service:s.api,heroes,previous:r.archive,now:()=>at})).updated,0);assert.equal(s.calls,3);
});
test('incomplete, mismatched and delayed component batches never produce synthetic series or mutate the previous archive',async()=>{
 const s=service(),current=await s.api.getStatistics(DEFAULT_FILTERS),before=emptyDailyLight(),bytes=JSON.stringify(before);
 for(const mutate of [c=>c.components[0].filters.region='europe',c=>c.components[1].records.pop(),c=>c.components[0].fetchedAt='2026-12-06T01:00:00Z',c=>c.components[0].error='429']){const c=structuredClone(current);mutate(c);assert.throws(()=>appendDailyBatch(before,c,heroes,{now:at}));assert.equal(JSON.stringify(before),bytes);}
 const legacy=structuredClone(current);legacy.components.forEach(c=>delete c.records);assert.equal(appendDailyBatch(before,legacy,heroes,{now:at}).frames.length,1);
});
test('explicit sync validates all sources before writes, preserves original bytes and backs up replaced local JSON',async()=>{
 const root=await fs.mkdtemp(path.join(tmpdir(),'how-consistency-'));
 try{const bundle=await readGraphBundle('public/data/snapshots'),ranks=await read('public/data/ranks/current.json'),means=await read('public/data/role-means/observations.json');for(const p of ['snapshots','ranks','role-means'])await fs.mkdir(path.join(root,p));for(const [file,bytes]of bundle.files)await fs.writeFile(path.join(root,'snapshots',file),bytes);await fs.writeFile(path.join(root,'snapshots/index.json'),JSON.stringify(bundle.index));const seed=structuredClone(ranks);if(seed.daily){seed.daily.frames=[];seed.daily.means=[];}await fs.writeFile(path.join(root,'ranks/current.json'),JSON.stringify(seed));await fs.writeFile(path.join(root,'role-means/observations.json'),JSON.stringify(means));const args={root,remote:{bundle,daily:ranks},remoteMeans:means,backupRoot:path.join(root,'backups')},original=await fs.readFile(path.join(root,'ranks/current.json'),'utf8');
 assert.equal((await syncGraphData(args)).applied,false);assert.equal(await fs.readFile(path.join(root,'ranks/current.json'),'utf8'),original);const result=await syncGraphData({...args,apply:true});assert.equal(result.providerRequests,0);assert.equal(await fs.readFile(path.join(result.backup,'ranks/current.json'),'utf8'),original);assert.deepEqual(await read(path.join(root,'ranks/current.json')),ranks);for(const [file,bytes]of bundle.files)assert.equal(await fs.readFile(path.join(root,'snapshots',file),'utf8'),bytes);assert.equal((await syncGraphData({...args,apply:true})).applied,false);
 const bad=structuredClone(means);bad.observations[0].roles.tank.value+=.1;const baseline=await fs.readFile(path.join(root,'ranks/current.json'),'utf8');await assert.rejects(syncGraphData({...args,remoteMeans:bad,apply:true}),/conflict/);assert.equal(await fs.readFile(path.join(root,'ranks/current.json'),'utf8'),baseline);
 const files=new Map(bundle.files),file=files.keys().next().value;files.set(file,files.get(file)+' ');await assert.rejects(syncGraphData({...args,remote:{bundle:{index:bundle.index,files},daily:ranks},apply:true}),/conflict/);
 }finally{assert(root.startsWith(path.join(tmpdir(),'how-consistency-')));await fs.rm(root,{recursive:true,force:true});}
});
test('per-hero patch cards preserve history without global latest hybrid notices; loading and failure are distinct',async()=>{
 const archive=await read('tests/fixtures/official-source-legacy.json'),dom=new JSDOM('<body>'),previous=globalThis.document;globalThis.document=dom.window.document;
 try{for(const lang of ['ko','en','ja']){setLanguage(lang);for(const key of ['ana','genji','kiriko','cassidy']){const card=renderHeroPatch(archive,key);assert(card.querySelector('h2'));assert.equal(card.dataset.heroKey,key);assert(!card.textContent.includes('patch.heroFallback'));}assert.equal(renderHeroPatch(null,'ana').dataset.patchState,'loading');assert.equal(renderHeroPatch(null,'ana',{status:'error'}).dataset.patchState,'error');assert(renderHeroPatch(null,'ana',{status:'error'}).textContent.includes(t('patch.heroError')));assert.equal(renderHeroPatch(archive,'unknown').dataset.patchState,'empty');assert.equal(heroPatchCardState(archive,'genji').status,'ready');assert.equal(heroPatchCardState({...archive,announcements:[]},'genji').result.patch.patchId,heroPatchCardState(archive,'genji').result.patch.patchId);}}
 finally{globalThis.document=previous;setLanguage('ko');dom.window.close();}
});
