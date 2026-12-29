import test from 'node:test';
import assert from 'node:assert/strict';
import {collectAllDailyV3,DAILY_ALL_DIVISIONS,DAILY_ORIGINAL_DIVISIONS} from '../scripts/lib/allDailyCollectionV3.js';
import {createStatisticsService} from '../src/services/statisticsService.js';
import {DEFAULT_FILTERS,divisionMembers} from '../src/models/statisticsModel.js';
import {dashboardAxis} from '../src/models/dashboardAxisModel.js';
import {appendDailyLight,expandDailyLight} from '../src/models/dailyLightModel.js';
const at=Date.parse('2026-12-16T01:00:00Z'),heroes=['tank','damage','support'].flatMap(role=>Array.from({length:5},(_,i)=>({key:role+'-'+i,role,name:role+i}))),empty=()=>({schemaVersion:1,generatedAt:null,cohorts:[]});
function provider({clock=()=>at,fail=null,missing=false}={}){let calls=[];const service=createStatisticsService({now:clock,fetcher:async url=>{const division=new URL(url).searchParams.get('competitive_division')??'all';calls.push(division);if(division===fail)return new Response('',{status:500});return Response.json(heroes.map((h,i)=>({hero:h.key,winrate:missing===true&&i===6||missing===h.role?null:50+DAILY_ORIGINAL_DIVISIONS.indexOf(division)*.1,pickrate:10,banrate:1})));}});return {service,calls};}
test('a wholly missing role never causes successful reporting-day ranks or deltas to be rewritten on cache reuse',async()=>{
 const p=provider({missing:'support'}),first=await collectAllDailyV3({service:p.service,heroes,previous:empty(),now:()=>at});assert(first.archive.cohorts.every(c=>c.ranks.support===null));
 const second=await collectAllDailyV3({service:null,heroes,previous:first.archive,now:()=>at+1000});assert.equal(second.requests,0);assert.equal(second.updated,0);assert.deepEqual(second.archive,first.archive);
});
test('nine originals create all sixteen rank/rate/mean conditions; composites never call provider and reruns call nothing',async()=>{
 const p=provider(),result=await collectAllDailyV3({service:p.service,heroes,previous:empty(),now:()=>at});assert.equal(p.calls.length,9);assert.equal(result.requests,9);assert.equal(result.failures.length,0);assert.equal(result.archive.cohorts.length,16);assert.equal(result.archive.daily.frames.length,16);assert.equal(result.archive.daily.means.length,16);
 for(const division of DAILY_ALL_DIVISIONS){const mean=result.archive.daily.means.find(m=>m.filters.division===division);const expected=division.endsWith('_plus')?divisionMembers(division).reduce((sum,d)=>sum+50+DAILY_ORIGINAL_DIVISIONS.indexOf(d)*.1,0)/divisionMembers(division).length:50+DAILY_ORIGINAL_DIVISIONS.indexOf(division)*.1;assert(Math.abs(mean.roles.tank.value-expected)<1e-9);}
 let saves=0;const again=await collectAllDailyV3({service:{getStatistics(){throw Error('Must reuse persisted originals');}},heroes,previous:result.archive,now:()=>at+1000,saveArchive:async()=>saves++});assert.equal(again.requests,0);assert.equal(again.observations,0);assert.equal(again.updated,0);assert.equal(again.complete,true);assert.deepEqual(again.failures,[]);assert.equal(saves,0);assert.deepEqual(again.archive,result.archive);
});
test('same-day rerun reuses the first seven derived identities despite later source comparison metadata',async()=>{
 const first=await collectAllDailyV3({service:provider().service,heroes,previous:empty(),now:()=>at});
 const nextAt=at+86400000,p=provider({clock:()=>nextAt});
 const service={async getStatistics(filters){return {...await p.service.getStatistics(filters),providerAgeSeconds:filters.division==='diamond'?2238:null};}};
 const second=await collectAllDailyV3({service,heroes,previous:first.archive,now:()=>nextAt});
 assert.equal(second.complete,true);assert.equal(second.archive.daily.frames.filter(f=>f.date==='2026-12-17').length,16);
 const bronze=second.archive.daily.frames.find(f=>f.date==='2026-12-17'&&f.filters.division==='bronze');
 const bronzePlus=second.archive.daily.frames.find(f=>f.date==='2026-12-17'&&f.filters.division==='bronze_plus');
 assert.equal(typeof bronze.components[0].collection.sameRecordsAsPrevious,'boolean');
 assert.equal(bronzePlus.components[0].collection.sameRecordsAsPrevious,undefined);
 let saves=0;const rerun=await collectAllDailyV3({service:null,heroes,previous:second.archive,now:()=>nextAt+7*3600000,saveArchive:async()=>saves++});
 assert.equal(rerun.complete,true);assert.deepEqual(rerun.failures,[]);assert.equal(rerun.requests,0);assert.equal(rerun.updated,0);assert.equal(rerun.observations,0);assert.equal(saves,0);assert.deepEqual(rerun.archive,second.archive);
});
test('missing derived observation or rank cohort is restored only from durable originals without replacing saved identities',async()=>{
 const first=await collectAllDailyV3({service:provider().service,heroes,previous:empty(),now:()=>at});
 const deleted='bronze_plus',saved=first.archive.daily.frames.find(f=>f.filters.division===deleted);
 const partial={...first.archive,cohorts:first.archive.cohorts.filter(c=>c.filters.division!==deleted),daily:{...first.archive.daily,frames:first.archive.daily.frames.filter(f=>f.id!==saved.id),means:first.archive.daily.means.filter(m=>m.id!==saved.id)}};
 let saves=0;const restored=await collectAllDailyV3({service:null,heroes,previous:partial,now:()=>at+1000,saveArchive:async()=>saves++});
 assert.equal(restored.complete,true);assert.deepEqual(restored.failures,[]);assert.equal(restored.requests,0);assert.equal(restored.observations,1);assert.equal(restored.updated,1);assert.equal(saves,1);assert.equal(restored.archive.daily.frames.length,16);assert.equal(restored.archive.daily.means.length,16);
 for(const frame of partial.daily.frames)assert.deepEqual(restored.archive.daily.frames.find(f=>f.id===frame.id),frame);
 const cohortOnly={...first.archive,cohorts:first.archive.cohorts.filter(c=>c.filters.division!==deleted)};
 saves=0;const rankRestored=await collectAllDailyV3({service:null,heroes,previous:cohortOnly,now:()=>at+1000,saveArchive:async()=>saves++});
 assert.equal(rankRestored.complete,true);assert.deepEqual(rankRestored.failures,[]);assert.equal(rankRestored.requests,0);assert.equal(rankRestored.observations,0);assert.equal(rankRestored.updated,1);assert.equal(saves,1);assert.deepEqual(rankRestored.archive.daily,first.archive.daily);assert.equal(rankRestored.archive.cohorts.length,16);
});
test('a genuinely different stored payload with the same identity remains blocked',async()=>{
 const first=await collectAllDailyV3({service:provider().service,heroes,previous:empty(),now:()=>at});
 const saved=first.archive.daily.frames.find(f=>f.filters.division==='bronze_plus');
 const changed={...saved,rates:saved.rates.map((rate,i)=>i===0?[rate[0]+.01,...rate.slice(1)]:rate)};
 const conflicted={...first.archive,daily:{...first.archive.daily,frames:first.archive.daily.frames.map(f=>f.id===saved.id?changed:f)}};
 let saves=0;await assert.rejects(collectAllDailyV3({service:null,heroes,previous:conflicted,now:()=>at+1000,saveArchive:async()=>saves++}),/Stored derived observation conflicts with saved originals/);assert.equal(saves,0);
 const original=first.archive.daily.frames.find(f=>f.filters.division==='bronze');
 const modified={...expandDailyLight(original),components:undefined,records:expandDailyLight(original).records.map((r,i)=>i===0?{...r,winRate:r.winRate+.01}:r)};
 assert.throws(()=>appendDailyLight(first.archive.daily,modified,heroes,{now:at+1000}),/Daily observation identity conflict/);
});
test('next reporting day stores new observations and retains the preceding day as the rank comparison baseline',async()=>{
 const dec28=Date.parse('2026-12-28T01:00:00Z'),dec29=dec28+86400000;
 const first=await collectAllDailyV3({service:provider({clock:()=>dec28}).service,heroes,previous:empty(),now:()=>dec28});
 const second=await collectAllDailyV3({service:provider({clock:()=>dec29}).service,heroes,previous:first.archive,now:()=>dec29});
 assert.equal(second.complete,true);assert.deepEqual(second.failures,[]);assert.equal(second.requests,9);assert.equal(second.archive.daily.frames.filter(f=>f.date==='2026-12-29').length,16);
 assert(second.archive.cohorts.every(c=>c.date==='2026-12-29'&&c.comparison?.date==='2026-12-28'));
 assert(second.archive.cohorts.every(c=>['tank','damage','support'].every(role=>c.comparison.deltas[role]!==null)));
});
test('all supported regions persist independent sixteen-grade histories and retry only a missing region',async()=>{
 const regions=['asia','europe','americas'],calls=[];
 let archive=empty(),failed=true;
 const service={async getStatistics(filters){calls.push(`${filters.region}:${filters.division}`);if(failed&&filters.region==='europe'&&filters.division==='silver')throw Error('Regional source unavailable');const offset={asia:0,europe:1,americas:2}[filters.region];const p=provider();const result=await p.service.getStatistics(filters);return {...result,filters,records:result.records.map(record=>({...record,winRate:record.winRate+offset}))};}};
 for(const region of regions){const result=await collectAllDailyV3({service,heroes,previous:archive,filters:{...DEFAULT_FILTERS,region},now:()=>at});archive=result.archive;}
 assert.equal(archive.daily.frames.filter(f=>f.filters.region==='asia').length,16);
 assert.equal(archive.daily.frames.filter(f=>f.filters.region==='americas').length,16);
 assert.equal(archive.daily.frames.filter(f=>f.filters.region==='europe').length,13);
 assert.equal(archive.daily.means.filter(f=>f.filters.region==='europe').length,13);
 failed=false;calls.length=0;
 for(const region of regions){const result=await collectAllDailyV3({service,heroes,previous:archive,filters:{...DEFAULT_FILTERS,region},now:()=>at+60000});archive=result.archive;}
 assert.deepEqual(calls,['europe:silver']);
 assert.equal(archive.daily.frames.length,48);
 assert.equal(archive.daily.means.length,48);
 assert.equal(new Set(archive.daily.frames.map(f=>f.id)).size,48);
 assert.deepEqual(regions.map(region=>archive.daily.means.find(mean=>mean.filters.region===region&&mean.filters.division==='all').roles.tank.value),[50,51,52]);
});
test('one grade failure preserves eight originals and valid derived conditions; bounded same-batch retry requests only missing grade',async()=>{
 const p=provider({fail:'silver'}),first=await collectAllDailyV3({service:p.service,heroes,previous:empty(),now:()=>at});assert.equal(first.archive.daily.frames.length,13);assert(first.failures.some(f=>f.division==='silver'));assert(!first.archive.daily.frames.some(f=>f.filters.division==='bronze_plus'));
 const next=provider({clock:()=>at+60000}),second=await collectAllDailyV3({service:next.service,heroes,previous:first.archive,now:()=>at+60000});assert.deepEqual(next.calls,['silver']);assert.equal(second.archive.cohorts.length,16);assert.equal(second.archive.daily.frames.length,16);
 const later=provider({clock:()=>at+3600000}),delayed=await collectAllDailyV3({service:later.service,heroes,previous:first.archive,now:()=>at+3600000});assert.equal(later.calls.length,8);assert(!later.calls.includes('all'));assert.equal(delayed.complete,true);assert.deepEqual(delayed.missing,[]);assert.equal(delayed.archive.cohorts.length,16);assert(first.archive.daily.frames.every(f=>delayed.archive.daily.frames.some(n=>n.id===f.id)));assert.deepEqual(delayed.archive.cohorts.find(c=>c.filters.division==='gold'),first.archive.cohorts.find(c=>c.filters.division==='gold'));const again=await collectAllDailyV3({service:null,heroes,previous:delayed.archive,now:()=>at+3601000});assert.equal(again.requests,0);
});
test('new hero null stays null without failing healthy grades; global 429 cooldown survives service restart',async()=>{
 const p=provider({missing:true}),result=await collectAllDailyV3({service:p.service,heroes,previous:empty(),now:()=>at});assert.equal(result.archive.cohorts.length,16);assert(result.archive.daily.frames.every(f=>f.rates[6][0]===null));assert(result.archive.daily.means.every(m=>m.roles.damage.count===4&&m.roles.damage.value===null));
 const attempts=[],r=await collectAllDailyV3({heroes,previous:empty(),now:()=>at,attempts,service:{getStatistics(){throw Object.assign(Error('HTTP 429'),{retryAt:at+3600000});}}});assert.equal(r.requests,1);assert(r.failedAll);assert.equal(attempts.filter(a=>a.kind==='daily-wide').length,1);const unavailable=await collectAllDailyV3({heroes,previous:empty(),now:()=>at,service:{getStatistics(){throw Object.assign(Error('HTTP 503'),{retryAt:at+3600000});}}});assert.equal(unavailable.requests,1);assert(unavailable.failedAll);
 const again=await collectAllDailyV3({heroes,previous:empty(),now:()=>at+1000,attempts,service:null});assert.equal(again.requests,0);assert(again.failedAll);
});
test('tight percentage-point axes include original precision and valid zero/100 without invented or degenerate scales',()=>{
 for(const input of [[49.31,49.34],[48.8,49.15],[49.9],[0],[100],[0,100]]){const d=dashboardAxis(input);assert(d.min<=Math.min(...input));assert(d.max>=Math.max(...input));assert(d.max>d.min);assert(d.min>=0&&d.max<=100);assert(d.ticks.length>=2&&d.ticks.length<=7);assert(d.ticks.every(v=>Number.isFinite(v)));}
 assert.equal(dashboardAxis([49.31,49.34]).step,.05);assert(dashboardAxis([48.8,49.15]).step<=.2);assert(dashboardAxis([49.31,49.34]).max-dashboardAxis([49.31,49.34]).min<.2);
});

test('repair budgets persist across restarts; failed repairs cannot erase original frames or claim full completion',async()=>{
 const first=await collectAllDailyV3({service:provider({fail:'silver'}).service,heroes,previous:empty(),now:()=>at}),attempts=[];let archive=first.archive;
 for(let n=1;n<=2;n++){const p=provider({clock:()=>at+n*3600000,fail:'gold'}),r=await collectAllDailyV3({service:p.service,heroes,previous:archive,now:()=>at+n*3600000,attempts});assert.equal(r.complete,false);assert(r.missing.includes('bronze_plus'));assert(first.archive.daily.frames.every(f=>r.archive.daily.frames.some(x=>x.id===f.id)));archive=r.archive;}
 assert.equal(attempts.filter(a=>a.kind==='daily-wide-repair').length,2);const p=provider({clock:()=>at+3*3600000}),r=await collectAllDailyV3({service:p.service,heroes,previous:archive,now:()=>at+3*3600000,attempts});assert.equal(r.requests,0);assert.equal(r.complete,false);assert.equal(attempts.at(-1).status,'partial');
});

test('delayed midnight execution keeps actual collection timestamps and the 10 KST reporting day across reruns',async()=>{
 const midnight=Date.parse('2026-12-17T15:01:00Z'),p=provider({clock:()=>midnight}),result=await collectAllDailyV3({service:p.service,heroes,previous:empty(),now:()=>midnight});assert(result.complete);assert(result.archive.cohorts.every(c=>c.date==='2026-12-17'&&c.collectedAt==='2026-12-17T15:01:00.000Z'));assert(result.archive.daily.frames.every(f=>f.date==='2026-12-18'&&f.collectedAt==='2026-12-17T15:01:00.000Z'));const same=await collectAllDailyV3({service:null,heroes,previous:result.archive,now:()=>midnight+3600000});assert.equal(same.requests,0);assert(same.complete);
});
