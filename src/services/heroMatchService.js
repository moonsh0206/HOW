import {HERO_MATCH_VERSION,HERO_MATCH_VERSIONS} from '../domain/heroMatch.js';
import {HERO_MATCH_PROFILES} from '../data/heroMatchProfiles.js';
import {HERO_MATCH_COUNTRIES} from '../data/heroMatchCountries.js';
export function createHeroMatchService({base=import.meta.env?.VITE_HERO_MATCH_API??'',fetcher=globalThis.fetch,now=()=>Date.now()}={}){
 const root=base.replace(/\/$/,'');let cache=new Map(),pending=new Map();
 async function request(path,options={}){const response=await fetcher(root+path,{...options,credentials:'omit',signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('Hero match API '+response.status);return response.json();}
 return {configured:!!root,async stats(country='all',version=HERO_MATCH_VERSION){
  if(!root)return {status:'unconfigured'};if(!/^(all|[A-Z]{2})$/.test(country))throw Error('Invalid country');if(!HERO_MATCH_VERSIONS.includes(version))throw Error('Unsupported quiz version');const key=version+':'+country,cached=cache.get(key);if(cached&&now()-cached.at<60000)return cached.data;if(pending.has(key))return pending.get(key);
  const promise=request('/v1/stats?country='+country+'&version='+version).then(data=>{if(data.quiz_version!==version||!['ready','insufficient'].includes(data.status)||!Array.isArray(data.heroes)||!Array.isArray(data.types)||!Array.isArray(data.countries)||!Number.isFinite(Date.parse(data.asOf))||!Number.isInteger(data.total)||data.total<0)throw Error('Invalid statistics');
   for(const [rows,keys]of [[data.heroes,HERO_MATCH_PROFILES.map(h=>h.key)],[data.types,HERO_MATCH_PROFILES.map(h=>h.typeKey)],[data.countries,HERO_MATCH_COUNTRIES]])if(rows.some(row=>!keys.includes(row.key)||!Number.isInteger(row.count)||row.count<1))throw Error('Invalid distribution');
   if([...data.heroes,...data.types].some(row=>row.count>data.total))throw Error('Invalid total');cache.set(key,{at:now(),data});return data;}).finally(()=>pending.delete(key));pending.set(key,promise);return promise;
 },async submit({answers,resultId,hero,country='ZZ',countryMode='manual',token='',version=HERO_MATCH_VERSION}){
  if(!HERO_MATCH_VERSIONS.includes(version))throw Error('Unsupported quiz version');if(!root)throw Error('Statistics not configured');const data=await request('/v1/results',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({result_id:resultId,quiz_version:version,hero_key:hero.key,type_key:hero.typeKey,country_code:country,country_mode:countryMode,consent:true,answers,turnstile_token:token})});cache.clear();return data;
 }};
}
