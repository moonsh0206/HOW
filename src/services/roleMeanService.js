import {normalizeRoleMeanArchive,roleRoster,MEAN_ROLES,ROLE_MEAN_VERSION} from '../models/roleMeanModel.js';
import {statisticsQuery} from '../models/statisticsModel.js';
import {compatibleDashboardObservation} from '../models/metaDashboardModel.js';
export function createRoleMeanService({base='/',fetcher=globalThis.fetch,now=Date.now,dailyService}={}){
 let cached,pending,expires=0;
 async function read(){if(cached&&now()<expires)return cached;if(pending)return pending;
  pending=(async()=>{const response=await fetcher(base+'data/role-means/observations.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Role mean archive unavailable');cached=normalizeRoleMeanArchive(await response.json());expires=now()+600000;return cached;})();try{return await pending;}finally{pending=null;}
 }
 return {async getHistory(filters,{days=7,heroes,refresh=false}={}){
  if(refresh)expires=0;
  if(![7,30].includes(days))throw Error('Invalid role history period');const primary=await read().then(archive=>({archive}),error=>({error})),dailyArchive=dailyService?await dailyService.get().then(r=>r.daily).catch(()=>null):null,roster=roleRoster(heroes);
  if(primary.error&&!dailyArchive?.means?.length)throw primary.error;
  const archive=primary.archive?{...primary.archive,observations:[...primary.archive.observations]}:{roster,observations:[],aggregateVersion:'how-role-hero-mean-v1',method:'equal-hero-weight-complete-roster'};
  const light=(dailyArchive?.means??[]).filter(m=>m.aggregateVersion===ROLE_MEAN_VERSION&&MEAN_ROLES.every(role=>JSON.stringify(dailyArchive.rosters[m.rosterId][role])===JSON.stringify(roster[role]))).map(m=>({...m,sources:[{kind:'daily-light',observationId:m.id}],roles:m.roles}));
  if(light.length){const merged=new Map(light.map(m=>[statisticsQuery(m.filters)+':'+m.collectedAt,m]));for(const row of archive.observations)merged.set(statisticsQuery(row.filters)+':'+row.collectedAt,row);archive.observations=[...merged.values()];}if(MEAN_ROLES.some(role=>JSON.stringify(roster[role])!==JSON.stringify(archive.roster[role]))){if(!light.length)throw Error('Role roster changed');archive.roster=roster;archive.observations=light;}
  const end=now(),start=end-days*86400000,query=statisticsQuery(filters),matching=archive.observations.filter(r=>statisticsQuery(r.filters)===query&&Date.parse(r.collectedAt)<=end),rows=matching.filter(r=>Date.parse(r.collectedAt)>=start).sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt));
  const daily=new Map();for(const row of rows)if(compatibleDashboardObservation(row,row,filters))daily.set(row.date,row);
  const dailyRows=[...daily.values()];
  const series=MEAN_ROLES.map(role=>({role,points:dailyRows.map((row,i)=>({day:row.date,time:Date.parse(row.collectedAt),observedAt:row.collectedAt,...row.roles[role],sources:row.sources,patch:row.patch,patchVerification:row.patchVerification,statisticsWindow:row.statisticsWindow,connectPrevious:i>0&&compatibleDashboardObservation(dailyRows[i-1],row,filters)&&!rows.some(g=>Date.parse(g.collectedAt)>Date.parse(dailyRows[i-1].collectedAt)&&Date.parse(g.collectedAt)<Date.parse(row.collectedAt)&&!compatibleDashboardObservation(g,g,filters))}))}));
  return {series,days,hasOlderObservations:matching.some(r=>Date.parse(r.collectedAt)<start&&Date.parse(r.collectedAt)>=end-30*86400000),latestAt:matching.map(r=>r.collectedAt).sort().at(-1)??null,aggregateVersion:archive.aggregateVersion,method:archive.method,available:series.some(s=>s.points.filter(p=>p.value!==null).length>=2),observedUntil:new Date(end).toISOString(),warningCount:0};
 }};
}
