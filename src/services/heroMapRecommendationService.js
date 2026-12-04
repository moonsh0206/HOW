import {statisticsQuery,validateFilters} from '../models/statisticsModel.js';
import {HERO_MAP_POLICY} from '../models/heroMapRecommendationModel.js';
import {mapPerformanceStart,mapPerformanceMark,mapPerformanceEnd} from './heroMapPerformance.js';
// Cache complete map cohorts, not individual heroes. Existing statisticsService
// owns request sharing, composite calculation, timeouts and provider cooldowns.
export function createHeroMapRecommendationService({statisticsService,mapService,now=Date.now,wait=ms=>new Promise(r=>setTimeout(r,ms)),spacingMs=150,concurrency=2,archiveSource=null}={}){
 const cache=new Map(),pending=new Map();
 const cohortKey=input=>JSON.stringify(['overfast',HERO_MAP_POLICY.version,statisticsQuery(validateFilters({...input,map:'all'}))]);
 // A consumer leaving must not cancel a scan another hero is about to reuse.
 function wake(job){for(const resolve of job.waiters)resolve();job.waiters.clear();}
 async function consumerReady(job){while(!job.keepAlive&&!job.consumers.size&&!job.abort.signal.aborted)await new Promise(resolve=>job.waiters.add(resolve));}
 function subscribe(job,signal,onProgress){
  if(signal?.aborted)return Promise.reject(new DOMException('Cancelled','AbortError'));
  clearTimeout(job.releaseTimer);
  if(!signal){job.keepAlive=true;job.listeners.add(onProgress);wake(job);return job.promise;}
  if(signal.aborted)return Promise.reject(new DOMException('Cancelled','AbortError'));
  return new Promise((resolve,reject)=>{
   const listener={onProgress};job.consumers.add(listener);job.listeners.add(onProgress);wake(job);
   function cleanup(){signal.removeEventListener('abort',abort);job.consumers.delete(listener);job.listeners.delete(onProgress);if(!job.settled&&!job.keepAlive&&!job.consumers.size)job.releaseTimer=setTimeout(()=>{if(!job.keepAlive&&!job.consumers.size){job.abort.abort();wake(job);}},200);}
   function abort(){cleanup();reject(new DOMException('Cancelled','AbortError'));}
   signal.addEventListener('abort',abort,{once:true});job.promise.then(value=>{cleanup();resolve(value);},error=>{cleanup();reject(error);});
  });
 }
 return {peek(input){return cache.get(cohortKey(input))?.result??null;},get(input,{signal,onProgress=()=>{}}={}){
  if(signal?.aborted)return Promise.reject(new DOMException('Cancelled','AbortError'));
  const trace=mapPerformanceStart(),filters=validateFilters({...input,map:'all'}),key=cohortKey(filters),hit=cache.get(key);
  mapPerformanceEnd(trace,'cache-checked',{hit:!!hit&&hit.expires>now()});
  if(hit&&hit.expires>now()){mapPerformanceEnd(trace,'cache-hit');return Promise.resolve({...hit.result,traceId:trace});}
  const existing=pending.get(key);if(existing&&!existing.abort.signal.aborted){mapPerformanceEnd(trace,'shared-pending');return subscribe(existing,signal,onProgress);}
  const job={abort:new AbortController(),consumers:new Set(),waiters:new Set(),listeners:new Set(),settled:false,keepAlive:false,releaseTimer:null};const scanSignal=job.abort.signal;job.promise=(async()=>{
   if(archiveSource){try{const stored=await archiveSource.load(filters);if(stored){cache.set(key,{result:stored,expires:stored.expiresAt});mapPerformanceEnd(trace,'static-archive-ready',{maps:stored.total,stale:stored.expiresAt<=now()});if(stored.expiresAt>now())return {...stored,traceId:trace};for(const listener of job.listeners)try{listener({cached:stored});}catch{}}}catch{mapPerformanceEnd(trace,'static-archive-unavailable');}}
   if(scanSignal.aborted)throw new DOMException('Cancelled','AbortError');
   const maps=await mapService.getMaps(),frames=[],failures=[];let cursor=0,checked=0,halted=false,nextStart=now();
   mapPerformanceEnd(trace,'metadata-ready',{maps:maps.length});
   async function worker(){while(!halted){
    await consumerReady(job);
    if(scanSignal.aborted)throw new DOMException('Cancelled','AbortError');
    const map=maps[cursor++];if(!map)return;const query={...filters,map:map.key};
    if(!statisticsService.canReuseStatistics?.(query)){const start=Math.max(now(),nextStart);nextStart=start+spacingMs;const delay=start-now();if(delay>0)await wait(delay);}
    await consumerReady(job);if(scanSignal.aborted)throw new DOMException('Cancelled','AbortError');
    if(halted)return;
    mapPerformanceMark(trace,'statistics-start',{map:map.key});
    try{const frame=await statisticsService.getStatistics(query);if(statisticsQuery(frame.filters)!==statisticsQuery(query)||frame.stale||frame.error)throw Object.assign(new Error(frame.error||'Invalid map observation'),{retryAt:frame.retryAt});frames.push(frame);}
    catch(error){failures.push({map:map.key,error:error.message});if(error.retryAt)halted=true;}
    mapPerformanceMark(trace,'statistics-ready',{map:map.key});const progress={checked:++checked,total:maps.length};for(const listener of job.listeners)try{listener(progress);}catch{}
   }}
   await Promise.all(Array.from({length:Math.min(2,Math.max(1,concurrency),maps.length)},worker));
   if(scanSignal.aborted)throw new DOMException('Cancelled','AbortError');
   const result={status:'ready',maps,frames,total:maps.length,traceId:trace,expiresAt:Math.max(now()+60000,frames.length?Math.min(...frames.map(f=>f.expiresAt)):0),failures,partial:frames.length!==maps.length};
   // Do not retain a failed/partial scan as a complete recommendation dataset.
   if(!result.partial&&frames.length)cache.set(key,{result,expires:Math.min(...frames.map(f=>f.expiresAt))});
   mapPerformanceEnd(trace,'collection-complete',{maps:maps.length,checked,partial:result.partial});return result;
  })().catch(error=>{mapPerformanceEnd(trace,'collection-error',{name:error.name});throw error;}).finally(()=>{job.settled=true;clearTimeout(job.releaseTimer);job.listeners.clear();if(pending.get(key)===job)pending.delete(key);});pending.set(key,job);return subscribe(job,signal,onProgress);
 }};
}
