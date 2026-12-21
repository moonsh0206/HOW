import {normalizeDailyLight,DAILY_LIGHT_VERSION} from './dailyLightModel.js';
import {statisticsQuery} from './statisticsModel.js';

export const HERO_HISTORY_VERSION='hero-history-v1';
const stable=value=>JSON.stringify(value,(_,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.entries(item).sort(([a],[b])=>a.localeCompare(b))):item);
export function emptyHeroHistory(){return {version:HERO_HISTORY_VERSION,months:[],files:new Map()};}
export function normalizeHeroHistoryMonth(raw,month){
 if(!/^\d{4}-\d{2}$/.test(month)||raw?.version!==HERO_HISTORY_VERSION||raw.month!==month||!raw.rosters||!Array.isArray(raw.frames)||Object.keys(raw).some(key=>!['version','month','rosters','frames'].includes(key))||raw.frames.some(frame=>frame.date?.slice(0,7)!==month))throw Error('Invalid hero history month');
 normalizeDailyLight({version:DAILY_LIGHT_VERSION,rosters:raw.rosters,frames:raw.frames,means:[]});
 return raw;
}
export function normalizeHeroHistoryIndex(raw){
 if(raw?.version!==HERO_HISTORY_VERSION||!Array.isArray(raw.months)||Object.keys(raw).some(key=>!['version','months','files'].includes(key))||raw.months.some(month=>!/^\d{4}-\d{2}$/.test(month))||new Set(raw.months).size!==raw.months.length||stable(raw.months)!==stable([...raw.months].sort()))throw Error('Invalid hero history index');
 return raw;
}
export function mergeHeroHistory(previous=emptyHeroHistory(),daily){
 normalizeHeroHistoryIndex(previous);const files=new Map(previous.files);
 for(const month of previous.months)normalizeHeroHistoryMonth(files.get(month),month);
 if(daily){normalizeDailyLight(daily);for(const month of new Set(daily.frames.map(frame=>frame.date.slice(0,7)))){
  const earlier=files.get(month)??{version:HERO_HISTORY_VERSION,month,rosters:{},frames:[]},rosters={...earlier.rosters},frames=new Map(earlier.frames.map(frame=>[frame.id,frame]));
  for(const frame of daily.frames.filter(row=>row.date.startsWith(month))){const roster=daily.rosters[frame.rosterId];if(!roster)throw Error('Missing daily hero roster');if(rosters[frame.rosterId]&&stable(rosters[frame.rosterId])!==stable(roster))throw Error('Hero history roster conflict');rosters[frame.rosterId]=roster;const prior=frames.get(frame.id);if(prior&&stable(prior)!==stable(frame))throw Error('Hero history observation conflict');frames.set(frame.id,frame);}
  files.set(month,normalizeHeroHistoryMonth({version:HERO_HISTORY_VERSION,month,rosters,frames:[...frames.values()].sort((a,b)=>a.collectedAt.localeCompare(b.collectedAt)||a.id.localeCompare(b.id))},month));
 }}
 const months=[...files.keys()].sort();return {version:HERO_HISTORY_VERSION,months,files};
}
export function heroHistoryFrames(archive,filters,start=-Infinity,end=Infinity){
 const key=statisticsQuery(filters);return archive.months.flatMap(month=>archive.files.get(month)?.frames??[]).filter(frame=>statisticsQuery(frame.filters)===key&&Date.parse(frame.collectedAt)>=start&&Date.parse(frame.collectedAt)<=end);
}
