import {expandDailyLight,rosterId} from './dailyLightModel.js';
import {rankRoster} from './rankArchiveModel.js';
import {statisticsQuery} from './statisticsModel.js';
import {DEFAULT_META_POLICY} from '../domain/metaPolicies.js';

const kstDay=at=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));
const daysAgo=(today,count)=>kstDay(Date.parse(`${today}T00:00:00+09:00`)-count*86400000);

// Recompute only from a complete, matching daily source roster under today's
// policy. The archive does not store historical Meta Scores.
export function heroMetaTrends(model,{now=Date.now()}={}){
 const {state}=model,daily=state.dailyRankArchive?.daily;
 if(!daily||state.metaPolicy?.version!==DEFAULT_META_POLICY.version||!state.heroes.length)return new Map();
 const rid=rosterId(rankRoster(state.heroes)),today=kstDay(now),start=daysAgo(today,6),query=statisticsQuery(state.statsFilters);
 const frames=daily.frames.filter(frame=>frame.date>=start&&frame.date<=today&&frame.rosterId===rid&&statisticsQuery(frame.filters)===query&&frame.rates.every(rate=>rate.length===3)).sort((a,b)=>a.date.localeCompare(b.date)||a.collectedAt.localeCompare(b.collectedAt));
 const byDay=new Map();for(const frame of frames)if(!byDay.has(frame.date))byDay.set(frame.date,frame);
 const trends=new Map();
 for(const frame of byDay.values()){
  const scored=model.enrichedHeroes(expandDailyLight(frame),frame.filters);
  for(const hero of scored){if(!Number.isFinite(hero.metaScore))continue;const points=trends.get(hero.key)??[];points.push({date:frame.date,score:hero.metaScore,patch:frame.patch,window:frame.statisticsWindow,provenance:frame.provenance?.version});trends.set(hero.key,points);}
 }
 return trends;
}

export function comparableMetaPoints(a,b){
 return Date.parse(`${b.date}T00:00:00Z`)-Date.parse(`${a.date}T00:00:00Z`)===86400000&&a.patch===b.patch&&a.window===b.window&&a.provenance===b.provenance;
}
