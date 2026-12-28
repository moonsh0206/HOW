import * as fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {normalizeShop} from '../src/models/shopModel.js';
const root='https://itemshop.gg/api/v1';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const read=async file=>{try{return JSON.parse(await fs.readFile(file,'utf8'));}catch{return null;}};
async function atomic(file,data){await fs.mkdir(path.dirname(file),{recursive:true});const tmp=file+'.'+process.pid+'.tmp';try{await fs.writeFile(tmp,JSON.stringify(data,null,2)+'\n');await fs.rename(tmp,file);}finally{await fs.rm(tmp,{force:true});}}
export async function collectShop({file='public/data/shop/overwatch.json',stateFile='.artifacts/shop-http-state.json',fetcher=fetch,now=Date.now(),apply=false,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 const previous=await read(file),state=await read(stateFile)??{};
 if(state.retryAt>now)return {changed:false,status:'retry-after'};
 async function get(url,etag){
  for(let attempt=1;attempt<=2;attempt++){
   let response;try{response=await fetcher(root+url,{headers:{'User-Agent':'HOW/1.0 (https://moonsh0206.github.io/HOW/)',...(etag?{'If-None-Match':etag}:{})},signal:AbortSignal.timeout(20000)});}
   catch(error){if(attempt===1){await wait(350);continue;}throw error;}
   const raw=response.headers.get('retry-after'),seconds=Number(raw),retryAt=Number.isFinite(seconds)&&raw!==null?now+Math.max(0,seconds)*1000:Date.parse(raw??'');
   if(response.status===429||response.status===503){
    if(Number.isFinite(retryAt)&&retryAt>now){state.retryAt=retryAt;if(attempt===1&&retryAt-now<=2000){await response.body?.cancel();await wait(retryAt-now);continue;}throw Error('Provider HTTP '+response.status+'; retry after '+new Date(retryAt).toISOString());}
    if(response.status===429){state.retryAt=now+3600000;throw Error('Provider HTTP 429');}
   }
   if([408,500,502,503,504].includes(response.status)&&attempt===1){await response.body?.cancel();await wait(350);continue;}
   if(response.status!==304&&!response.ok)throw Error('HTTP '+response.status);
   return response;
  }
 }
 try{
  const rotation=await get('/rotations',state.rotationETag);
  if(rotation.status!==304){const data=await rotation.json();if(typeof data?.data?.overwatch?.fingerprint!=='string')throw Error('Invalid rotations');state.latestFingerprint=data.data.overwatch.fingerprint;state.rotationETag=rotation.headers.get('etag');}
  // Rotate once per hour, revalidate the cached body at least every six hours.
  // A freshness renewal changes the public observation timestamp, not its prices.
  const matchingCache=previous?.contentVersion===2&&state.snapshotDigest===digest(previous);
  if(matchingCache&&state.fingerprint===state.latestFingerprint&&now-Date.parse(previous.checkedAt)<21600000)return {changed:false,status:'unchanged',requests:1};
  const response=await get('/shop/overwatch',matchingCache?state.etag:null);
  let candidate;
  if(response.status===304){if(!previous)throw Error('304 without cache');candidate={...previous,checkedAt:new Date(now).toISOString()};}
  else{candidate=normalizeShop(await response.json(),{now,previous});if(candidate.stale)return {changed:false,status:'provider-stale'};state.etag=response.headers.get('etag');}
  state.fingerprint=state.latestFingerprint;state.retryAt=null;
  // Cached HTTP state can outlive an unsuccessful JSON publication. Never pair
  // that ETag with an older checkout and treat a new body as a cached old one.
  state.snapshotDigest=digest(candidate);
  const changed=JSON.stringify(previous)!==JSON.stringify(candidate);
  if(apply&&changed)await atomic(file,candidate);
  return {changed,status:candidate.items.length?'ready':'empty',items:candidate.items.length,requests:2,candidate:apply?undefined:candidate};
 }catch(error){return {changed:false,status:'cached-on-error',error:error.message};}
 finally{if(apply)await atomic(stateFile,state);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){const report=await collectShop({apply:process.argv.includes('--apply')});console.log(JSON.stringify(report,null,2));await atomic('.artifacts/shop-collection-report.json',{checkedAt:new Date().toISOString(),...report});if(['cached-on-error','retry-after','provider-stale'].includes(report.status))process.exitCode=1;if(process.env.GITHUB_OUTPUT)await fs.appendFile(process.env.GITHUB_OUTPUT,'changed='+report.changed+'\n');}
