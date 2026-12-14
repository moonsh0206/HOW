import {hotHeroes} from './insights.js';
import {statisticsNeedsReview,rateStatus} from '../models/statisticsQuality.js';
export function recentTrendChanges(heroes,current,previous){
 if(!hotHeroes([],current,previous).available)return [];
 const old=new Map(previous.records.map(r=>[r.hero,r]));return heroes.flatMap(hero=>{const a=old.get(hero.key),b=hero.statistics;if(statisticsNeedsReview(a)||statisticsNeedsReview(b))return [];const rows=[['pickRate',.3,1],['winRate',.2,.5]].flatMap(([metric,min,reference])=>{if(rateStatus(a,metric)!=='available'||rateStatus(b,metric)!=='available')return [];const delta=b[metric]-a[metric];return Math.abs(delta)+1e-9>=min?[{hero,metric,before:a[metric],after:b[metric],delta,strength:Math.abs(delta)/reference}]:[];});return rows.sort((a,b)=>b.strength-a.strength||a.metric.localeCompare(b.metric)).slice(0,1);}).sort((a,b)=>b.strength-a.strength||a.hero.key.localeCompare(b.hero.key)).slice(0,3);
}
