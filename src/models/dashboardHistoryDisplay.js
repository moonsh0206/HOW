import {statisticsQuery} from './statisticsModel.js';
import {compatibleDashboardObservation} from './metaDashboardModel.js';
import {meanRoleRecords,MEAN_ROLES} from './roleMeanModel.js';
import {rateStatus,statisticsNeedsReview} from './statisticsQuality.js';
import {kstCalendarStart} from './kstCalendarWindow.js';
// Presentation only. Stored complete-roster means and original observations stay unchanged.
export function coveredRoleMeans(records,heroes){
 const means=meanRoleRecords(records,heroes),byKey=new Map(records.map(r=>[r.hero,r]));
 for(const role of MEAN_ROLES){const valid=heroes.filter(h=>h.role===role&&!statisticsNeedsReview(byKey.get(h.key))&&rateStatus(byKey.get(h.key),'winRate')==='available');
  means[role]={...means[role],members:valid.map(h=>h.key).sort(),excludedHeroes:heroes.filter(h=>h.role===role&&!valid.some(v=>v.key===h.key)).map(h=>h.key)};
  if(means[role].value===null&&valid.length)Object.assign(means[role],{value:valid.reduce((sum,h)=>sum+byKey.get(h.key).winRate,0)/valid.length,partial:true});
 }return means;
}
export function dashboardHistoryDisplay(history,current,heroes,filters,{days=7,now=Date.now()}={}){
 const start=kstCalendarStart(now,days),series=(history?.series??[]).map(s=>({...s,points:s.points.filter(p=>p.time>=start&&p.time<=now).map(p=>({...p,stored:p.stored!==false}))}));
 if(current&&statisticsQuery(current.filters)===statisticsQuery(filters)&&!current.error&&compatibleDashboardObservation(current,current,filters)){
  const time=Date.parse(current.fetchedAt);if(Number.isFinite(time)&&time>=start&&time<=now){
   const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(time)),means=coveredRoleMeans(current.records,heroes);
   for(const s of series){const latest=s.points.at(-1);if(latest&&time<=latest.time)continue;
    const previous=s.points.filter(p=>p.day!==day).at(-1);
    s.points=s.points.filter(p=>p.day!==day);
    s.points.push({day,time,observedAt:current.fetchedAt,...means[s.role],stored:false,patch:current.patch,statisticsWindow:current.statisticsWindow,connectPrevious:!!previous&&Date.parse(day)-Date.parse(previous.day)===86400000&&Number.isFinite(previous.value)&&previous.patch===current.patch&&previous.statisticsWindow===(current.statisticsWindow??'unverified-patch-window')&&JSON.stringify(previous.members??[])===JSON.stringify(means[s.role].members)});
   }
  }
 }
 const dates=[...new Set(series.flatMap(s=>s.points.filter(p=>Number.isFinite(p.value)).map(p=>p.day)))].sort(),shown=new Set(dates),times=series.flatMap(s=>s.points.filter(p=>shown.has(p.day)&&Number.isFinite(p.value)).map(p=>p.time)).sort((a,b)=>a-b);
 for(const s of series){let previousIndex=-1;const original=s.points;s.points=original.flatMap((p,i)=>{if(!shown.has(p.day))return [];const connectPrevious=previousIndex>=0&&Date.parse(p.day)-Date.parse(original[previousIndex].day)===86400000&&p.connectPrevious&&original.slice(previousIndex+1,i+1).every(v=>v.connectPrevious&&Number.isFinite(v.value));previousIndex=i;return [{...p,connectPrevious}];});}
 return {...history,series,available:series.some(s=>s.points.filter(p=>Number.isFinite(p.value)).length>=2),latestAt:times.length?new Date(times.at(-1)).toISOString():null};
}
