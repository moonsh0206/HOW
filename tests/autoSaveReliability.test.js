import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardHistoryDisplay,coveredRoleMeans} from '../src/models/dashboardHistoryDisplay.js';
import {roleWinHistory} from '../src/models/metaDashboardModel.js';
import {originalProvenance} from '../src/models/statisticsProvenance.js';
import {appendDailyLight,emptyDailyLight,expandDailyLight,normalizeDailyLight} from '../src/models/dailyLightModel.js';
import {buildRankFrame,validateRankArchive} from '../src/models/rankArchiveModel.js';
import {patchObservationDecision,officialPatchEvents} from '../src/models/patchObservationV3Model.js';
const DAY=86400000,base=Date.parse('2026-12-01T01:00:00Z'),heroes=['tank','damage','support'].flatMap(role=>Array.from({length:5},(_,i)=>({key:role+'-'+i,name:role+i,role}))),filters={platform:'pc',gamemode:'competitive',region:'asia',division:'diamond',map:'all'};
const frame=(at=base)=>({filters,fetchedAt:new Date(at).toISOString(),collectedAt:new Date(at).toISOString(),source:'OverFast API',provenance:originalProvenance(filters),patch:null,statisticsWindow:'unverified-patch-window',records:heroes.map((h,i)=>({hero:h.key,winRate:55-i%5,pickRate:15-i%5,banRate:2}))});
test('new source-only V2 official records participate in the milestone supersession gate without inventing a deployment time',()=>{
 const sourceUrl='https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-03',events=officialPatchEvents({patches:[],officialRecords:[{patchId:'patch-2026-12-03',publishedDate:'2026-12-03',sources:[{sourceUrl}]}]},[]);
 assert.equal(events.length,1);assert.equal(events[0].effectiveVerified,false);assert.equal(events[0].sourceUrl,sourceUrl);
 const patch={id:'patch-2026-12-01',publishedDate:'2026-12-01',effectiveAt:new Date(base).toISOString(),effectiveVerified:true};assert.equal(patchObservationDecision({patch,events:[patch,...events],now:base+7*DAY}).reason,'newer-patch-effective-time-unverified');
});
test('a later announced patch with unknown deployment cannot be saved as the preceding patch milestone',()=>{
 const patch={id:'season',publishedDate:'2026-12-01',effectiveAt:new Date(base).toISOString(),effectiveVerified:true},later={id:'hotfix',publishedDate:'2026-12-03',effectiveVerified:false};
 assert.equal(patchObservationDecision({patch,events:[patch,later],now:base+7*DAY}).reason,'newer-patch-effective-time-unverified');
});
test('graph retains all calendar days, adds exact-cohort unsaved current without mutating archive, and respects period/cohort',()=>{
 const now=base+19*DAY+3600000,snapshots=Array.from({length:20},(_,i)=>frame(base+i*DAY)),history=roleWinHistory({snapshots},heroes,filters,{days:30,now}),before=JSON.stringify(history),current=frame(now);
  for(const days of [7,30]){const shown=dashboardHistoryDisplay(history,current,heroes,filters,{days,now});assert(shown.series.every(s=>s.points.length===Math.min(days,20)&&s.points.at(-1).time===now&&s.points.at(-1).stored===false));assert(shown.series.every(s=>s.points[0].connectPrevious===false));}
 assert.equal(JSON.stringify(history),before);
 assert(dashboardHistoryDisplay(history,{...current,filters:{...filters,region:'europe'}},heroes,filters,{days:30,now}).series.every(s=>s.points.at(-1).stored===true));
 assert(dashboardHistoryDisplay(history,current,heroes,{...filters,map:'busan'},{days:30,now}).series.every(s=>s.points.at(-1).stored===true));
});
test('null launch hero never becomes zero or discards healthy roles; three rates stored and legacy two-rate records remain readable',()=>{
 const all=[...heroes,{key:'new-hero',role:'damage',name:'New'}],current=frame();current.records.push({hero:'new-hero',winRate:null,pickRate:null,banRate:null});
 const daily=appendDailyLight(emptyDailyLight(),current,all,{now:base}),expanded=expandDailyLight(daily.frames[0]);assert.equal(expanded.records.at(-1).winRate,null);assert.equal(expanded.records[0].banRate,2);assert.equal(daily.means[0].roles.damage.value,null);assert.equal(daily.means[0].roles.damage.count,5);
 const shown=coveredRoleMeans(expanded.records,all);assert.equal(shown.damage.value,53);assert.equal(shown.damage.partial,true);assert.deepEqual(shown.damage.excludedHeroes,['new-hero']);
 const old=structuredClone(daily);old.frames[0].rates=old.frames[0].rates.map(r=>r.slice(0,2));normalizeDailyLight(old);assert.equal(expandDailyLight(old.frames[0]).records[0].banRate,undefined);
 const previous=buildRankFrame({heroes,current:frame()}),next={...current,fetchedAt:new Date(base+3*DAY).toISOString(),patch:'verified-new-patch'},row=buildRankFrame({heroes:all,current:next,previous});validateRankArchive({schemaVersion:1,cohorts:[row]});assert.equal(row.comparison.date,previous.date);assert.equal(row.comparison.patchChanged,true);assert.equal(row.comparison.commonRanks.damage.length,5);assert.equal(row.ranks.damage.includes('new-hero'),false);assert.equal(Object.keys(row.comparison.deltas.support).length,5);
 assert.equal(buildRankFrame({heroes:all,current:next,previous:{...previous,metaPolicyId:'old'}}).comparison,null);
});
