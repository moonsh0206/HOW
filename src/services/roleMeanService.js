import {normalizeRoleMeanArchive,roleRoster,MEAN_ROLES,ROLE_MEAN_VERSION} from '../models/roleMeanModel.js';
import {roleMeanRecovery} from '../data/roleMeanRecovery.js';
import {statisticsQuery} from '../models/statisticsModel.js';
import {compatibleDashboardObservation} from '../models/metaDashboardModel.js';
import {expandDailyLight} from '../models/dailyLightModel.js';
import {coveredRoleMeans} from '../models/dashboardHistoryDisplay.js';
import {kstCalendarStart} from '../models/kstCalendarWindow.js';
export function createRoleMeanService({base='/',fetcher=globalThis.fetch,now=Date.now,dailyService}={}){
 let cached,pending,expires=0;
 async function read(){if(cached&&now()<expires)return cached;if(pending)return pending;
  pending=(async()=>{const response=await fetcher(base+'data/role-means/observations.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Role mean archive unavailable');cached=normalizeRoleMeanArchive(await response.json());expires=now()+600000;return cached;})();try{return await pending;}finally{pending=null;}
 }
 return {async getHistory(filters,{days=7,heroes,refresh=false}={}){
  if(refresh)expires=0;
  if(![7,30,90].includes(days))throw Error('Invalid role history period');const primary=await read().then(archive=>({archive}),error=>({error})),dailyArchive=dailyService?await dailyService.get().then(r=>r.daily).catch(()=>null):null,roster=roleRoster(heroes);
  if(primary.error&&!dailyArchive?.means?.length)throw primary.error;
  // Historical observations retain their observation-time roster, not today's roster.
  const archive=primary.archive??{roster,observations:[],aggregateVersion:ROLE_MEAN_VERSION,method:'equal-hero-weight-complete-roster'};
  const light=(dailyArchive?.means??[]).filter(m=>m.aggregateVersion===ROLE_MEAN_VERSION&&dailyArchive.rosters[m.rosterId]).map(m=>({...m,sources:[{kind:'daily-light',observationId:m.id}],observationRoster:dailyArchive.rosters[m.rosterId]}));
  const merged=new Map(archive.observations.map(m=>[statisticsQuery(m.filters)+':'+m.collectedAt,{...m,observationRoster:m.observationRoster??archive.roster}]));
  for(const m of light)merged.set(statisticsQuery(m.filters)+':'+m.collectedAt,m);
  const end=now(),start=kstCalendarStart(end,days),query=statisticsQuery(filters),matching=[...merged.values()].filter(r=>statisticsQuery(r.filters)===query&&Date.parse(r.collectedAt)<=end),rows=matching.filter(r=>Date.parse(r.collectedAt)>=start).sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt));
  const daily=new Map();for(const row of rows)if(compatibleDashboardObservation(row,row,filters))daily.set(row.date,row);
  const dailyRows=[...daily.values()];
  const coverage=(row,role)=>{
   const mean=row.roles[role],members=row.observationRoster[role];
   if(mean.value!==null)return {...mean,members};
   const source=dailyArchive?.frames?.find(f=>f.id===row.id&&f.rosterId===row.rosterId);
   if(source){const scopedHeroes=Object.entries(row.observationRoster).flatMap(([role,keys])=>keys.map(key=>({key,role}))),partial=coveredRoleMeans(expandDailyLight(source).records,scopedHeroes)[role];if(partial.count===mean.count&&partial.targetCount===mean.targetCount&&Number.isFinite(partial.value))return partial;}
   const recovered=roleMeanRecovery.find(r=>r.id===row.id&&r.rosterId===row.rosterId&&r.role===role&&r.collectedAt===row.collectedAt);
   if(recovered&&recovered.members.length===mean.count&&recovered.excluded.length===mean.excludedCount&&members.length===mean.targetCount&&JSON.stringify([...recovered.members.map(m=>m.key),...recovered.excluded].sort())===JSON.stringify([...members].sort())&&recovered.members.every(m=>Number.isFinite(m.winRate)&&m.winRate>=0&&m.winRate<=100)){
    return {...mean,value:recovered.members.reduce((sum,m)=>sum+m.winRate,0)/mean.count,members:recovered.members.map(m=>m.key).sort(),partial:true,excludedHeroes:recovered.excluded};
   }
   return {...mean,members};
  };
  const series=MEAN_ROLES.map(role=>({role,points:dailyRows.map((row,i)=>{
   const current=coverage(row,role),prev=i>0?coverage(dailyRows[i-1],role):null;
   return {day:row.date,time:Date.parse(row.collectedAt),observedAt:row.collectedAt,...current,sources:row.sources,patch:row.patch,patchVerification:row.patchVerification,statisticsWindow:row.statisticsWindow,connectPrevious:!!prev&&Date.parse(row.date)-Date.parse(dailyRows[i-1].date)===86400000&&Number.isFinite(prev.value)&&Number.isFinite(current.value)&&JSON.stringify([...prev.members].sort())===JSON.stringify([...current.members].sort())&&compatibleDashboardObservation(dailyRows[i-1],row,filters)&&!rows.some(g=>Date.parse(g.collectedAt)>Date.parse(dailyRows[i-1].collectedAt)&&Date.parse(g.collectedAt)<Date.parse(row.collectedAt)&&!compatibleDashboardObservation(g,g,filters))};
  })}));
  return {series,days,hasOlderObservations:matching.some(r=>Date.parse(r.collectedAt)<start&&Date.parse(r.collectedAt)>=end-90*86400000),latestAt:matching.map(r=>r.collectedAt).sort().at(-1)??null,aggregateVersion:archive.aggregateVersion,method:archive.method,available:series.some(s=>s.points.filter(p=>p.value!==null).length>=2),observedUntil:new Date(end).toISOString(),warningCount:Number(!!primary.error)+Number(!!dailyService&&!dailyArchive)};
 }};
}
