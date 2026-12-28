import {statisticsQuery} from './statisticsModel.js';
import {rateStatus,statisticsNeedsReview} from './statisticsQuality.js';

// Top quarter of measured heroes in the same role and exact statistics cohort.
// Ties at the cutoff share the highlight; missing and review values never rank.
export function topRoleMetric(hero,field,statistics,filters,roster){
 if(!hero?.role||!['winRate','pickRate','banRate'].includes(field)||!statistics?.filters||statisticsQuery(statistics.filters)!==statisticsQuery(filters))return false;
 const keys=new Set(roster.filter(h=>h.role===hero.role).map(h=>h.key));
 const rows=(statistics.records??[]).filter(r=>keys.has(r.hero)&&!statisticsNeedsReview(r)&&rateStatus(r,field)==='available');
 if(rows.length<4||!rows.some(r=>r.hero===hero.key))return false;
 const values=rows.map(r=>r[field]).sort((a,b)=>b-a),cutoff=values[Math.ceil(values.length*.25)-1];
 return rows.find(r=>r.hero===hero.key)[field]>=cutoff;
}
