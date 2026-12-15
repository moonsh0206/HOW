// Same-origin static feeds only. No third-party requests on page views.
export function createDashboardFeedsService({base=import.meta.env?.BASE_URL??'/',fetcher=globalThis.fetch}={}){
 const pending=new Map();let expires=0;
 return {get(file){
  if(Date.now()>=expires){pending.clear();expires=Date.now()+300000;}
  if(!pending.has(file))pending.set(file,Promise.resolve().then(()=>fetcher(base+'data/'+file,{cache:'no-cache',signal:AbortSignal.timeout(8000)})).then(r=>r.ok?r.json():null).catch(()=>null));
  return pending.get(file);
 }};
}
