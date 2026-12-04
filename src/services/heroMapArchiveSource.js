import {HERO_MAP_POLICY} from '../models/heroMapRecommendationModel.js';
import {statisticsQuery,DEFAULT_FILTERS} from '../models/statisticsModel.js';
import {MAP_KEYS,safeMapScreenshot} from '../models/mapModel.js';
import {validatedProvenance} from '../models/statisticsProvenance.js';
export function normalizeHeroMapArchive(raw,filters,{now=Date.now()}={}){
 if(!Number.isFinite(now)||!Number.isFinite(Date.parse(raw?.generatedAt))||Date.parse(raw.generatedAt)>now||raw?.schemaVersion!==1||raw.policyVersion!==HERO_MAP_POLICY.version||raw.provider!=='overfast'||statisticsQuery(raw.filters)!==statisticsQuery({...filters,map:'all'})||!Array.isArray(raw.maps)||!Array.isArray(raw.frames)||raw.maps.length!==MAP_KEYS.size||raw.frames.length!==raw.maps.length)throw Error('Invalid map archive scope');
 const keys=raw.maps.map(m=>m.key);if(new Set(keys).size!==keys.length||keys.some(k=>!MAP_KEYS.has(k)))throw Error('Incomplete map archive');
 const seen=new Set();let roster;
 for(const f of raw.frames){const origin=validatedProvenance(f),at=Date.parse(f.fetchedAt);if(!origin||origin.provider!=='OverFast API'||!keys.includes(f.filters.map)||seen.has(f.filters.map)||statisticsQuery({...f.filters,map:'all'})!==statisticsQuery(raw.filters)||!Number.isFinite(at)||at>now||now-at>86400000||!Number.isFinite(f.expiresAt)||f.expiresAt>at+3600000||f.expiresAt<=at||f.stale||f.error||!Array.isArray(f.records)||!f.records.length)throw Error('Invalid map archive observation');seen.add(f.filters.map);const members=f.records.map(r=>r.hero).sort();if(new Set(members).size!==members.length||members.some(k=>!/^[-a-z0-9]+$/.test(k))||roster&&JSON.stringify(roster)!==JSON.stringify(members))throw Error('Map archive hero roster differs');roster=members;}
 const times=raw.frames.map(f=>Date.parse(f.fetchedAt));if(Math.max(...times)-Math.min(...times)>HERO_MAP_POLICY.maxSpanMs)throw Error('Map archive observation span');
 return {status:'ready',maps:raw.maps.map(m=>({...m,screenshot:safeMapScreenshot(m.screenshot,m.key)})),frames:raw.frames,total:raw.maps.length,partial:false,failures:[],expiresAt:Math.min(...raw.frames.map(f=>f.expiresAt)),origin:'static-verified-observations'};
}
export function createHeroMapArchiveSource({base='/',fetcher=globalThis.fetch,now=Date.now}={}){
 let pending,cached,recheck=0;
 return {async load(filters){
  if(statisticsQuery({...filters,map:'all'})!==statisticsQuery(DEFAULT_FILTERS))return null;
  if(cached&&now()<recheck)return normalizeHeroMapArchive(cached,filters,{now:now()});
  if(pending)return pending;
  pending=(async()=>{const response=await fetcher(base+'data/hero-map-recommendations/asia-pc-competitive-diamond_plus.json',{cache:'no-cache',signal:AbortSignal.timeout(1500)});if(!response.ok)throw Error('Map archive unavailable');const raw=await response.json(),result=normalizeHeroMapArchive(raw,filters,{now:now()});cached=raw;recheck=now()+300000;return result;})();try{return await pending;}finally{pending=null;}
 }};
}
