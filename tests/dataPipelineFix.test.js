import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {JSDOM} from 'jsdom';
import {dailyAsiaDecision} from '../scripts/lib/dailyAsiaObservation.js';
import {collectDivisionBatch} from '../scripts/lib/divisionBatch.js';
import {expandSnapshotFile} from '../src/models/snapshotV2Model.js';
import {createRoleMeanService} from '../src/services/roleMeanService.js';
import {normalizeHeroes} from '../src/models/heroModel.js';
import {dashboardHistoryChart} from '../src/views/dashboardHistoryView.js';
import {DEFAULT_FILTERS,normalizeStatistics} from '../src/models/statisticsModel.js';
import {extractOfficialAnnouncements} from '../scripts/lib/officialPatchParser.js';
import {collectOfficialPatchNotes} from '../scripts/collect-official-patch-notes.js';
import {normalizeOfficialPatches,selectCurrentPatchNote,latestHeroPatch} from '../src/models/officialPatchModel.js';
import {validatePatchUpdate} from '../scripts/lib/patchPublication.js';
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
async function temporaryDirectory(prefix){const parent=tmpdir();await fs.mkdir(parent,{recursive:true});return fs.mkdtemp(join(parent,prefix));}
test('daily Asia cutoff, same-day reuse, failure budget and Retry-After',()=>{
 const now=Date.parse('2026-12-04T01:00:00Z');assert.equal(dailyAsiaDecision({now:now-1}).reason,'before-daily-cutoff');assert(dailyAsiaDecision({now}).collect);
 assert.equal(dailyAsiaDecision({now:now+3600000,observations:[{collectedAt:new Date(now).toISOString()}]}).reason,'daily-already-preserved');
 assert.equal(dailyAsiaDecision({now,attempts:[{at:new Date(now-1000).toISOString(),retryAt:new Date(now+1000).toISOString()}]}).reason,'provider-cooldown');
 assert.equal(dailyAsiaDecision({now,attempts:[{at:new Date(now-1000).toISOString()},{at:new Date(now-2000).toISOString()}]}).reason,'attempt-budget');
});
test('daily batch uses exactly three original ranks and derives diamond+ without inventing six others',async()=>{
 const calls=[],at='2026-12-04T01:00:00Z';const raw=await collectDivisionBatch({heroKeys:['ana'],requestedDivisions:['diamond','master','grandmaster'],now:()=>Date.parse(at),service:{async getStatistics(filters){calls.push(filters.division);return {filters,fetchedAt:at,records:normalizeStatistics([{hero:'ana',winrate:51,pickrate:8,banrate:0}])};}}});
 assert.deepEqual(calls,['diamond','master','grandmaster']);assert.equal(raw.divisions.bronze.status,'uncollected');const frames=expandSnapshotFile(raw,{includeDerived:true});assert(frames.some(f=>f.filters.division==='diamond_plus'));assert(!frames.some(f=>f.filters.division==='bronze'));
});
test('real archive range: seven-day singleton and 30-day spaced observations remain separate without fabricated dates',async()=>{
 const archive=await read('public/data/role-means/observations.json'),heroes=normalizeHeroes(await read('tests/fixtures/overfast-heroes.json'));
 const service=createRoleMeanService({now:()=>Date.parse('2026-12-04T05:00:00Z'),fetcher:async()=>({ok:true,json:async()=>archive})});const short=await service.getHistory(DEFAULT_FILTERS,{days:7,heroes}),long=await service.getHistory(DEFAULT_FILTERS,{days:30,heroes});
 assert(short.series.every(s=>s.points.length===1));assert(long.series.every(s=>s.points.length>=3));assert(long.series[0].points.some(p=>p.day==='2026-11-06'));
  const dom=new JSDOM(''),previous=globalThis.document;globalThis.document=dom.window.document;try{const chart=dashboardHistoryChart(long);assert(!chart.querySelector('path').getAttribute('d').includes('L'));assert.equal(chart.querySelectorAll('circle').length,long.series.reduce((n,s)=>n+s.points.length,0));}finally{globalThis.document=previous;dom.window.close();}
});
test('empty 7-day history offers 30-day control, distinct from corrupt/load failure',async()=>{
 const archive=await read('public/data/role-means/observations.json');archive.observations=archive.observations.filter(r=>r.date<'2026-12-01');const heroes=normalizeHeroes(await read('tests/fixtures/overfast-heroes.json'));
 const s=createRoleMeanService({now:()=>Date.parse('2026-12-04T05:00:00Z'),fetcher:async()=>({ok:true,json:async()=>archive})}),data=await s.getHistory(DEFAULT_FILTERS,{heroes});assert(data.hasOlderObservations);assert(data.series.every(s=>!s.points.length));
 const dom=new JSDOM(''),old=globalThis.document;globalThis.document=dom.window.document;try{assert(dashboardHistoryChart(data).querySelector('[data-dashboard-history-expand]'));}finally{globalThis.document=old;dom.window.close();}
 await assert.rejects(createRoleMeanService({fetcher:async()=>({ok:true,json:async()=>({})})}).getHistory(DEFAULT_FILTERS,{heroes}));
});
test('announcement survives detail parser failure and never replaces a hero-specific verified change',async()=>{
 const base=await read('tests/fixtures/official-patch-baseline.json'),html=locale=>`<div class="PatchNotes-patch PatchNotes-live"><span class="anchor" id="patch-2026-12-03"></span><h3 class="PatchNotes-patchTitle">${locale==='ko-kr'?'공식 패치 노트':'Official patch notes'}</h3><div class="PatchNotesHeroUpdate"></div></div>`;
 assert.equal(extractOfficialAnnouncements(html('ko-kr'),{locale:'ko-kr',sourceUrl:'https://overwatch.blizzard.com/ko-kr/news/patch-notes/live/2026/12/'})[0].publishedDate,'2026-12-03');
 const dir=await temporaryDirectory('how-announcement-test-'),target=join(dir,'notes.json');try{await fs.writeFile(target,JSON.stringify(base));const fetcher=async url=>({ok:true,text:async()=>html(url.includes('ko-kr')?'ko-kr':'en-us')});const first=await collectOfficialPatchNotes({target,apply:true,fetcher});assert(first.applied);assert(first.analysisErrors.length);const next=normalizeOfficialPatches(await read(target));validatePatchUpdate(base,next);assert.equal(selectCurrentPatchNote(next).analysisStatus,'pending');assert.equal(selectCurrentPatchNote(next).sourceId,'patch-2026-12-03');assert.deepEqual(latestHeroPatch(next,'ana'),latestHeroPatch(base,'ana'));assert.deepEqual(next.patches,base.patches);assert.equal((await collectOfficialPatchNotes({target,apply:true,fetcher})).applied,false);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
import {collectGraphObservations} from '../scripts/lib/graphCollection.js';
import {verifyRoleMeanPublication} from '../scripts/lib/graphArchive.js';
test('daily graph integration preserves full batch and appends three-rank day only; failed day is withheld',async()=>{
 const dir=await temporaryDirectory('how-daily-test-'),root=join(dir,'snapshots');
 try{await fs.mkdir(root);await fs.writeFile(join(root,'index.json'),JSON.stringify({schemaVersion:1,snapshots:[]}));let clock=Date.parse('2026-12-04T01:00:00Z'),calls=0,fail=false;
 const options={root,ledgerPath:join(dir,'ledger.json'),plan:{regions:['asia'],dailyAsia:true},heroKeys:['ana'],heroesService:{async getHeroes(){return {heroes:[{key:'ana'}]};}},now:()=>clock,dryRun:false,service:{async getStatistics(filters){calls++;if(fail&&filters.division==='master')throw Error('503');return {filters,fetchedAt:new Date(clock).toISOString(),records:normalizeStatistics([{hero:'ana',winrate:51,pickrate:8,banrate:0}])};}}};
 assert.equal((await collectGraphObservations(options)).updated,1);assert.equal(calls,9);assert.equal((await collectGraphObservations(options)).updated,0);clock+=86400000;assert.equal((await collectGraphObservations(options)).updated,1);assert.equal(calls,12);assert.equal((await collectGraphObservations(options)).updated,0);const before=await fs.readFile(join(root,'index.json'),'utf8');clock+=86400000;fail=true;assert.equal((await collectGraphObservations(options)).failures,1);assert.equal(await fs.readFile(join(root,'index.json'),'utf8'),before);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('derived role publication verification rejects stale and missing public JSON',async()=>{
 const expected=await read('public/data/role-means/observations.json');assert.equal((await verifyRoleMeanPublication({base:'https://example.com/HOW/data/snapshots/',expected,fetcher:async url=>{assert.equal(url.pathname,'/HOW/data/role-means/observations.json');return {ok:true,json:async()=>expected};}})).observations,expected.observations.length);
 await assert.rejects(verifyRoleMeanPublication({base:'https://example.com/HOW/data/snapshots/',expected,attempts:1,fetcher:async()=>({ok:true,json:async()=>({...expected,generatedAt:'2026-11-01T00:00:00Z'})})}),/differ/);
 await assert.rejects(verifyRoleMeanPublication({base:'https://example.com/HOW/data/snapshots/',expected,attempts:1,fetcher:async()=>({ok:false,status:503})}),/503/);
});
test('role publication waits for transient CDN failure and Retry-After, then verifies exact JSON',async()=>{
 const expected=await read('public/data/role-means/observations.json');let calls=0;const waits=[];
 const result=await verifyRoleMeanPublication({base:'https://example.com/HOW/data/snapshots/',expected,attempts:3,delay:async ms=>waits.push(ms),fetcher:async()=>++calls===1?{ok:false,status:503,headers:{get:key=>key==='retry-after'?'3':null}}:{ok:true,json:async()=>expected}});
 assert.equal(result.attempts,2);assert.equal(calls,2);assert.deepEqual(waits,[3000]);
 let mismatches=0;await assert.rejects(verifyRoleMeanPublication({base:'https://example.com/HOW/data/snapshots/',expected,attempts:2,delay:async()=>{},fetcher:async()=>{mismatches++;return {ok:true,json:async()=>({...expected,generatedAt:'2026-11-01T00:00:00Z'})};}}),/2 attempts.*differ/);assert.equal(mismatches,2);
});
