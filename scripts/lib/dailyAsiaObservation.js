// Reviewed opt-in daily scope: three original ranks, not a fabricated composite.
const day=at=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));
export function dailyAsiaDecision({now,observations=[],attempts=[]}){
 if(!Number.isFinite(now))throw Error('Invalid daily clock');
 const date=day(now),cutoff=Date.parse(date+'T10:00:00+09:00');
 if(now<cutoff)return {collect:false,reason:'before-daily-cutoff'};
 if(observations.some(o=>Date.parse(o.collectedAt)>=cutoff&&Date.parse(o.collectedAt)<=now))return {collect:false,reason:'daily-already-preserved'};
 const recent=attempts.filter(a=>Date.parse(a.at)<=now&&now-Date.parse(a.at)<86400000);
 if(recent.length>=2)return {collect:false,reason:'attempt-budget'};
 const retryAt=Math.max(-Infinity,...attempts.map(a=>Date.parse(a.retryAt)).filter(Number.isFinite));
 if(retryAt>now)return {collect:false,reason:'provider-cooldown',retryAt:new Date(retryAt).toISOString()};
 return {collect:true,reason:'daily-observation',milestone:'daily-asia-diamond-plus',targetPatch:null,patchVerified:false};
}
