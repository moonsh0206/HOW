import {DEFAULT_FILTERS,statisticsQuery} from '../../src/models/statisticsModel.js';
import {appendDailyBatch,emptyDailyLight} from '../../src/models/dailyLightModel.js';
import {buildRankFrame,validateRankArchive,rankRoster,scorePolicyId,recommendationPolicyId} from '../../src/models/rankArchiveModel.js';
import {RANK_POLICY_ID,rankDay} from '../../src/models/dailyRankModel.js';
export async function collectDailyV3({service,heroes,previous,filters=DEFAULT_FILTERS,now=Date.now}){
 validateRankArchive(previous);const at=now(),date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));
 if(at<Date.parse(date+'T10:00:00+09:00'))return {archive:previous,updated:0,requests:0,reason:'before-daily-cutoff'};
 const key=statisticsQuery(filters),old=previous.cohorts.find(r=>statisticsQuery(r.filters)===key),daily=previous.daily??emptyDailyLight();
 if(old?.date===rankDay(new Date(at).toISOString())&&old.policyId===RANK_POLICY_ID&&old.metaPolicyId===scorePolicyId()&&old.recommendationPolicyId===recommendationPolicyId()&&JSON.stringify(old.roster)===JSON.stringify(rankRoster(heroes))&&daily.frames.some(f=>f.collectedAt===old.collectedAt&&statisticsQuery(f.filters)===key))return {archive:previous,updated:0,requests:0,reason:'daily-already-preserved'};
 // One composite call shares its three original requests with patch collection.
 const current=await service.getStatistics(filters);if(rankDay(current.fetchedAt)!==rankDay(new Date(at).toISOString()))throw Error('Daily observation outside reporting day');
 const light=appendDailyBatch(daily,current,heroes,{now:now()}),row=buildRankFrame({heroes,current,previous:old});if(Object.values(row.ranks).every(v=>v===null))throw Error('No classifiable daily role');
 const archive=validateRankArchive({schemaVersion:1,generatedAt:new Date(now()).toISOString(),cohorts:[...previous.cohorts.filter(r=>statisticsQuery(r.filters)!==key),row],daily:light});return {archive,updated:1,requests:3,current,reason:'collected'};
}
