import {hotTrend,HOT_V3_POLICY} from '../domain/hotTrend.js';
import {statisticsQuery} from './statisticsModel.js';

export function validateHotSelections(rows=[]){
 if(!Array.isArray(rows))throw Error('Invalid HOT selections');
 const seen=new Set();for(const row of rows){const query=statisticsQuery(row.filters);
  if(row.version!==HOT_V3_POLICY.version||seen.has(query)||!Number.isFinite(Date.parse(row.selectedAt))||!Number.isFinite(Date.parse(row.previousAt))||!Array.isArray(row.heroes)||!row.heroes.length||row.heroes.length>3)throw Error('Invalid HOT selection');seen.add(query);
  const elapsed=Date.parse(row.selectedAt)-Date.parse(row.previousAt);if(elapsed<86400000||elapsed>7*86400000)throw Error('Invalid HOT comparison interval');
  for(const h of row.heroes)if(typeof h.key!=='string'||!['tank','damage','support'].includes(h.role)||!['A','B','C'].includes(h.trendStage)||![h.statistics?.winRate,h.statistics?.pickRate,h.previousWinRate,h.previousPickRate,h.winDelta,h.pickDelta,h.hotScore].every(Number.isFinite)||h.statistics.winRate<0||h.statistics.winRate>100||h.statistics.pickRate<1||h.statistics.pickRate>100||h.hotScore<0||h.hotScore>100||h.winDelta<.1-1e-9||h.pickDelta<.1-1e-9||Math.abs(h.statistics.winRate-h.previousWinRate-h.winDelta)>1e-9||Math.abs(h.statistics.pickRate-h.previousPickRate-h.pickDelta)>1e-9)throw Error('Invalid historical HOT metrics');
 }return rows;
}
export function mergeHotSelections(...groups){const map=new Map();for(const rows of groups){validateHotSelections(rows);for(const row of rows){const key=statisticsQuery(row.filters),old=map.get(key);if(!old||row.selectedAt>old.selectedAt)map.set(key,row);else if(row.selectedAt===old.selectedAt&&JSON.stringify(row)!==JSON.stringify(old))throw Error('HOT observation conflict');}}return [...map.values()].sort((a,b)=>statisticsQuery(a.filters).localeCompare(statisticsQuery(b.filters)));}
// Reuse HOT v3 exactly. Only the latest compatible baseline 1–7 days earlier is eligible.
export function archiveHotSelections(observations,heroes,previous=[]){
 const grouped=new Map();for(const s of observations){const at=s.collectedAt??s.fetchedAt;if(!Number.isFinite(Date.parse(at))||s.stale||s.error)continue;const key=statisticsQuery(s.filters);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push({...s,collectedAt:at,fetchedAt:at});}
 let result=previous;for(let rows of grouped.values()){rows=[...new Map(rows.map(r=>[r.collectedAt,r])).values()];rows.sort((a,b)=>a.collectedAt.localeCompare(b.collectedAt));for(let i=1;i<rows.length;i++){const current=rows[i];if(result.some(r=>statisticsQuery(r.filters)===statisticsQuery(current.filters)&&r.selectedAt>=current.collectedAt))continue;const roster=heroes.filter(h=>current.records.some(r=>r.hero===h.key)),enriched=roster.map(h=>({...h,statistics:current.records.find(r=>r.hero===h.key)}));
   for(let j=i-1;j>=0;j--){const prior=rows[j],delta=Date.parse(current.collectedAt)-Date.parse(prior.collectedAt);if(delta<86400000)continue;if(delta>7*86400000)break;const hot=hotTrend(enriched,current,prior);if(!hot.available)continue;
    if(hot.heroes.length){const row={version:HOT_V3_POLICY.version,filters:current.filters,selectedAt:hot.currentAt,previousAt:hot.previousAt,observationId:statisticsQuery(current.filters)+'|'+current.collectedAt,previousObservationId:statisticsQuery(prior.filters)+'|'+prior.collectedAt,heroes:hot.heroes.map(h=>({key:h.key,role:h.role,statistics:{hero:h.key,winRate:h.statistics.winRate,pickRate:h.statistics.pickRate,banRate:h.statistics.banRate??null},previousWinRate:h.previousWinRate,previousPickRate:h.previousPickRate,winDelta:h.winDelta,pickDelta:h.pickDelta,hotScore:h.hotScore,trendStage:h.trendStage}))};result=mergeHotSelections(result,[row]);}break;
   }
  }}return result;
}
export function retainedHotSelection(archive,filters,heroes){
 const row=archive?.daily?.hotSelections?.find(r=>statisticsQuery(r.filters)===statisticsQuery(filters)&&r.version===HOT_V3_POLICY.version);if(!row)return null;
 return {...row,heroes:row.heroes.flatMap(saved=>{const hero=heroes.find(h=>h.key===saved.key);return hero?[{...hero,...saved,tier:null,metaScore:null}]:[];})};
}
