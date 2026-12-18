import {validateHotSelections,mergeHotSelections} from './hotSelectionModel.js';
﻿import {statisticsQuery} from './statisticsModel.js';
import {validatedProvenance,OBSERVATION_TOLERANCE_MS} from './statisticsProvenance.js';
import {meanRoleRecords,roleRoster,ROLE_MEAN_VERSION} from './roleMeanModel.js';
import {rateStatus} from './statisticsQuality.js';
import {combineDivisionStatistics} from './compositeStatisticsModel.js';
import {derivedProvenance} from './statisticsProvenance.js';
export const DAILY_LIGHT_VERSION='daily-light-v3';
export const DAILY_HOT_RETENTION_DAYS=14;
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v),day=at=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));
export function lightObservationId(filters,at){return statisticsQuery(filters)+'|'+at;}
export function rosterId(roster){let h=2166136261;for(const c of stable(roster))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return 'roster-'+h.toString(16);}
export function emptyDailyLight(){return {version:DAILY_LIGHT_VERSION,frames:[],rosters:{},means:[]};}
export function expandDailyLight(frame){return {source:frame.source,filters:frame.filters,collectedAt:frame.collectedAt,fetchedAt:frame.collectedAt,aggregateAt:null,provenance:frame.provenance,observationStart:frame.observationStart,components:frame.components,patch:frame.patch,patchVerification:frame.patchVerification,statisticsWindow:frame.statisticsWindow,records:frame.heroes.map((hero,i)=>({hero,winRate:frame.rates[i][0],pickRate:frame.rates[i][1],...(frame.rates[i].length===3?{banRate:frame.rates[i][2]}:{}),...(frame.quality[i]??{})})),lightweight:true,observationId:frame.id,...(frame.provenance?.kind==='original'&&frame.components[0]?.collection?{collection:frame.components[0].collection}:{})};}
function dailyOriginValid(s){
 const p=validatedProvenance(s),components=s.components,at=Date.parse(s.collectedAt??s.fetchedAt),start=Date.parse(s.observationStart);if(!p||!Array.isArray(components)||!components.length||!Number.isFinite(start)||start>at||at-start>OBSERVATION_TOLERANCE_MS)return false;
 for(const c of components){const a=c.collection;if(a&&(a.kind!=='http-success'||a.status!==200||['responseHash','recordsHash'].some(k=>a[k]!==null&&!/^[a-f0-9]{64}$/.test(a[k]??''))||['responseDate','lastModified','etag','cacheControl','cacheStatus'].some(k=>a[k]!==null&&(typeof a[k]!=='string'||a[k].length>2048))))return false;}
 const expected=p.kind==='derived'?p.members:[s.filters.division],divisions=components.map(c=>c.division),times=components.map(c=>Date.parse(c.collectedAt));return stable([...divisions].sort())===stable([...expected].sort())&&times.every(Number.isFinite)&&Math.min(...times)===start&&Math.max(...times)===at;
}
export function normalizeDailyLight(raw){
 if(!raw||raw.version!==DAILY_LIGHT_VERSION||!Array.isArray(raw.frames)||!Array.isArray(raw.means)||!raw.rosters||Object.keys(raw).some(k=>!['version','frames','rosters','means','hotSelections'].includes(k)))throw Error('Invalid daily light archive');
 for(const [id,roster]of Object.entries(raw.rosters))if(rosterId(roster)!==id||Object.keys(roster).sort().join(',')!=='damage,support,tank'||Object.values(roster).some(r=>!Array.isArray(r)||!r.length)||new Set(Object.values(roster).flat()).size!==Object.values(roster).flat().length)throw Error('Invalid daily roster');
 validateHotSelections(raw.hotSelections);
 const seen=new Set();for(const f of raw.frames){
  if(Object.keys(f).some(k=>!['id','date','collectedAt','observationStart','filters','source','provenance','components','patch','patchVerification','statisticsWindow','rosterId','heroes','rates','quality'].includes(k))||f.id!==lightObservationId(f.filters,f.collectedAt)||seen.has(f.id)||!Number.isFinite(Date.parse(f.collectedAt))||f.date!==day(f.collectedAt)||!raw.rosters[f.rosterId]||!Array.isArray(f.heroes)||!Array.isArray(f.rates)||!Array.isArray(f.quality)||f.heroes.length!==f.rates.length||f.heroes.length!==f.quality.length||f.quality.some(q=>q!==null&&(!q||Object.keys(q).some(k=>!['quality','missingByMetric','reviewByMetric','missingDivisions','reviewDivisions'].includes(k))))||stable([...f.heroes].sort())!==stable(Object.values(raw.rosters[f.rosterId]).flat().sort())||f.rates.some(r=>!Array.isArray(r)||![2,3].includes(r.length)||r.some(v=>v!==null&&(!Number.isFinite(v)||v<0||v>100))))throw Error('Invalid daily light observation');
  seen.add(f.id);const expanded=expandDailyLight(f);if(!dailyOriginValid(expanded))throw Error('Incompatible daily provenance');
 }
 const means=new Set();for(const m of raw.means){if(means.has(m.id)||m.id!==lightObservationId(m.filters,m.collectedAt)||m.date!==day(m.collectedAt)||!raw.rosters[m.rosterId]||!/^how-role-hero-mean-v[0-9]+$/.test(m.aggregateVersion??'')||!dailyOriginValid(m))throw Error('Invalid daily role mean');means.add(m.id);
  for(const role of ['tank','damage','support']){const r=m.roles?.[role],n=raw.rosters[m.rosterId][role].length;if(!r||r.targetCount!==n||!Number.isInteger(r.count)||r.count<0||r.count>n||r.excludedCount!==n-r.count||r.count!==n&&r.value!==null||r.count===n&&(!Number.isFinite(r.value)||r.value<0||r.value>100))throw Error('Invalid daily mean coverage');}
 }
 return raw;
}
export function appendDailyLight(previous,current,heroes,{now=Date.now()}={}){
 normalizeDailyLight(previous);if(current.stale||current.error||!validatedProvenance(current)||Date.parse(current.fetchedAt)>now||current.records.length!==heroes.length||new Set(current.records.map(r=>r.hero)).size!==heroes.length||heroes.some(h=>!current.records.some(r=>r.hero===h.key)))throw Error('Incomplete daily observation');
 const roster=roleRoster(heroes),rid=rosterId(roster);if(previous.rosters[rid]&&stable(previous.rosters[rid])!==stable(roster))throw Error('Roster identifier conflict');
 const id=lightObservationId(current.filters,current.fetchedAt),frame={id,date:day(current.fetchedAt),collectedAt:current.fetchedAt,observationStart:current.observationStart??current.fetchedAt,filters:current.filters,source:current.source,provenance:current.provenance,components:(current.components??[current]).map(c=>({division:c.filters.division,collectedAt:c.fetchedAt,cacheAgeSeconds:c.providerAgeSeconds??null,...(c.collection?{collection:c.collection}:{})})),patch:current.patch??null,patchVerification:current.patchVerification??null,statisticsWindow:current.statisticsWindow??'unverified-patch-window',rosterId:rid,heroes:heroes.map(h=>h.key),rates:heroes.map(h=>{const r=current.records.find(r=>r.hero===h.key);return ['winRate','pickRate','banRate'].map(k=>rateStatus(r,k)==='available'?r[k]:null);}),quality:heroes.map(h=>{const r=current.records.find(r=>r.hero===h.key),q={};if(r.quality)q.quality=r.quality;for(const k of ['missingDivisions','reviewDivisions'])if(r[k]?.length)q[k]=r[k];for(const k of ['missingByMetric','reviewByMetric']){const nonempty=Object.fromEntries(Object.entries(r[k]??{}).filter(([,v])=>v?.length));if(Object.keys(nonempty).length)q[k]=nonempty;}return Object.keys(q).length?q:null;})};
 const {heroes:unused,rates,quality,...metadata}=frame,mean={...metadata,aggregateVersion:ROLE_MEAN_VERSION,roles:meanRoleRecords(current.records,heroes)};
 const frames=new Map(previous.frames.map(f=>[f.id,f])),means=new Map(previous.means.map(m=>[m.id,m]));for(const [map,row]of [[frames,frame],[means,mean]]){if(map.has(id)&&stable(map.get(id))!==stable(row))throw Error('Daily observation identity conflict');map.set(id,row);}
 return normalizeDailyLight({version:DAILY_LIGHT_VERSION,...(previous.hotSelections?{hotSelections:previous.hotSelections}:{}),rosters:{...previous.rosters,[rid]:roster},frames:[...frames.values()].filter(f=>Date.parse(f.collectedAt)>now-DAILY_HOT_RETENTION_DAYS*86400000).sort((a,b)=>a.collectedAt.localeCompare(b.collectedAt)||a.id.localeCompare(b.id)),means:[...means.values()].sort((a,b)=>a.collectedAt.localeCompare(b.collectedAt)||a.id.localeCompare(b.id))});
}
export function mergeDailyLight(a=emptyDailyLight(),b=emptyDailyLight()){
 normalizeDailyLight(a);normalizeDailyLight(b);const rosters={...a.rosters};for(const [key,value]of Object.entries(b.rosters)){if(rosters[key]&&stable(rosters[key])!==stable(value))throw Error('Daily roster conflict');rosters[key]=value;}
 const merge=(left,right)=>{const map=new Map(left.map(r=>[r.id,r]));for(const row of right){if(map.has(row.id)&&stable(map.get(row.id))!==stable(row))throw Error('Daily archive conflict');map.set(row.id,row);}return [...map.values()].sort((x,y)=>x.collectedAt.localeCompare(y.collectedAt)||x.id.localeCompare(y.id));};
 const frames=merge(a.frames,b.frames),latest=Math.max(-Infinity,...frames.map(f=>Date.parse(f.collectedAt)));return normalizeDailyLight({version:DAILY_LIGHT_VERSION,...(a.hotSelections||b.hotSelections?{hotSelections:mergeHotSelections(a.hotSelections??[],b.hotSelections??[])}:{}),rosters,frames:frames.filter(f=>Date.parse(f.collectedAt)>latest-DAILY_HOT_RETENTION_DAYS*86400000),means:merge(a.means,b.means)});
}

// Keep the three already-fetched originals and derive the second composite within
// the same collection boundary. Legacy archives cannot be inverted into originals.
export function appendDailyBatch(previous,current,heroes,options={}){
 const parts=current.components??[];
 if(current.filters.division!=='diamond_plus'||!parts.some(c=>Array.isArray(c.records)))return appendDailyLight(previous,current,heroes,options);
 const divisions=['diamond','master','grandmaster'];
 if(parts.length!==3||divisions.some(d=>parts.filter(c=>c.filters?.division===d).length!==1)||parts.some(c=>!Array.isArray(c.records)||statisticsQuery(c.filters)!==statisticsQuery({...current.filters,division:c.filters.division})))throw Error('Incomplete daily original batch');
 const times=parts.map(c=>Date.parse(c.fetchedAt));
 if(times.some(t=>!Number.isFinite(t))||Math.max(...times)-Math.min(...times)>OBSERVATION_TOLERANCE_MS||new Set(times.map(t=>day(new Date(t).toISOString()))).size!==1||new Set(parts.map(c=>c.statisticsWindow??'unverified-patch-window')).size!==1||new Set(parts.map(c=>c.patch??null)).size!==1)throw Error('Incompatible daily original batch');
 let next=appendDailyLight(previous,current,heroes,options);
 for(const part of parts)next=appendDailyLight(next,part,heroes,options);
 const filters={...current.filters,division:'master_plus'},members=parts.filter(c=>c.filters.division!=='diamond'),at=Math.max(...members.map(c=>Date.parse(c.fetchedAt)));
 const master={...current,filters,provenance:derivedProvenance(filters),components:members,records:combineDivisionStatistics(filters,members),fetchedAt:new Date(at).toISOString(),observationStart:new Date(Math.min(...members.map(c=>Date.parse(c.fetchedAt)))).toISOString()};
 return appendDailyLight(next,master,heroes,options);
}
