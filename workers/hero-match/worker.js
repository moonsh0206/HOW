import {matchHeroes,HERO_MATCH_VERSION,HERO_MATCH_VERSIONS} from '../../src/domain/heroMatch.js';
import {HERO_MATCH_COUNTRIES} from '../../src/data/heroMatchCountries.js';
export const MIN_COHORT=20,MIN_CELL=5;
const FIELDS=new Set(['result_id','country_code','hero_key','type_key','quiz_version','country_mode','consent','answers','turnstile_token']);
const response=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const allowed=env=>(env.ALLOWED_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean);
const sha=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(b=>b.toString(16).padStart(2,'0')).join('');
async function readBody(request){
 if(!(request.headers.get('content-type')??'').startsWith('application/json'))throw Error('content-type');
 const reader=request.body?.getReader();if(!reader)throw Error('body');let bytes=0,chunks=[];
 while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>8192){await reader.cancel();throw Error('size');}chunks.push(value);}
 const body=new Uint8Array(bytes);let offset=0;for(const c of chunks){body.set(c,offset);offset+=c.length;}return JSON.parse(new TextDecoder().decode(body));
}
function validate(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!FIELDS.has(k))||body.consent!==true||!HERO_MATCH_VERSIONS.includes(body.quiz_version)||!/^\w{8}-\w{4}-4\w{3}-[89ab]\w{3}-\w{12}$/i.test(body.result_id??'')||!/^[0-9a-f-]{36}$/i.test(body.result_id)||!HERO_MATCH_COUNTRIES.includes(body.country_code)||!['manual','infer'].includes(body.country_mode)||typeof body.turnstile_token!=='string'||body.turnstile_token.length>2048)throw Error('input');
 const hero=matchHeroes(body.answers,undefined,{version:body.quiz_version}).top[0].hero;
 if(hero.key!==body.hero_key||hero.typeKey!==body.type_key)throw Error('result');return hero;
}
export function createHeroMatchWorker({now=()=>new Date(),verifyFetch=globalThis.fetch}={}){
 return {async fetch(request,env){
  const origin=request.headers.get('origin'),origins=allowed(env),cors=origin&&origins.includes(origin)?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{};
  if(origin&&!origins.includes(origin))return response({error:'origin'},403);
  const url=new URL(request.url),local=env.ENVIRONMENT==='local'&&['127.0.0.1','localhost'].includes(url.hostname);
  if(request.method==='OPTIONS'){if(!origin||!origins.includes(origin))return response({error:'origin'},403);return new Response(null,{status:204,headers:{...cors,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'}});}
  const reply=(v,status=200,extra={})=>response(v,status,{...cors,...extra});
  if(!['GET','POST'].includes(request.method))return reply({error:'method'},405);
  if(!env.DB)return reply({error:'unavailable'},503);
  try{
   if(!local){
    if(!env.RATE_LIMITER||typeof env.RATE_LIMIT_SALT!=='string'||env.RATE_LIMIT_SALT.length<32)return reply({error:'unavailable'},503);
    const ip=request.headers.get('cf-connecting-ip');if(!ip)return reply({error:'unavailable'},503);
    const key=await sha(env.RATE_LIMIT_SALT+now().toISOString().slice(0,10)+ip);const limited=await env.RATE_LIMITER.limit({key});if(!limited.success)return reply({error:'rate-limit'},429,{'Retry-After':'60'});
   }
   if(url.pathname==='/v1/stats'&&request.method==='GET'){
    const country=url.searchParams.get('country')??'all',version=url.searchParams.get('version')??HERO_MATCH_VERSION;if(!HERO_MATCH_VERSIONS.includes(version)||country!=='all'&&!HERO_MATCH_COUNTRIES.includes(country))return reply({error:'query'},400);
    const where='quiz_version = ?'+(country==='all'?'':' AND country_code = ?'),bindings=country==='all'?[version]:[version,country];
    const queries=[env.DB.prepare(`SELECT COUNT(*) AS count FROM results WHERE ${where}`).bind(...bindings),env.DB.prepare(`SELECT hero_key AS key, COUNT(*) AS count FROM results WHERE ${where} GROUP BY hero_key ORDER BY count DESC, hero_key ASC`).bind(...bindings),env.DB.prepare(`SELECT type_key AS key, COUNT(*) AS count FROM results WHERE ${where} GROUP BY type_key ORDER BY count DESC, type_key ASC`).bind(...bindings),env.DB.prepare('SELECT country_code AS key, COUNT(*) AS count FROM results WHERE quiz_version = ? GROUP BY country_code ORDER BY count DESC, country_code ASC').bind(version)];
    const [totals,heroes,types,countries]=await env.DB.batch(queries),total=Number(totals.results[0].count),enough=total>=MIN_COHORT;
    return reply({status:enough?'ready':'insufficient',quiz_version:version,country,total:enough?total:0,heroes:enough?heroes.results.filter(r=>r.count>=MIN_CELL).slice(0,5):[],types:enough?types.results.filter(r=>r.count>=MIN_CELL):[],countries:countries.results.filter(r=>r.count>=MIN_COHORT),minimumCohort:MIN_COHORT,minimumCell:MIN_CELL,asOf:now().toISOString()});
   }
   if(url.pathname!=='/v1/results'||request.method!=='POST')return reply({error:'not-found'},404);
   if(!origin)return reply({error:'origin'},403);
   let body;try{body=await readBody(request);validate(body);}catch{return reply({error:'invalid-result'},400);}
   const country=body.country_mode==='infer'?(HERO_MATCH_COUNTRIES.includes(request.cf?.country)?request.cf.country:'ZZ'):body.country_code;
   const previous=await env.DB.prepare('SELECT hero_key,type_key,quiz_version,country_code FROM results WHERE result_id = ?').bind(body.result_id).first();
   if(previous){const same=previous.hero_key===body.hero_key&&previous.type_key===body.type_key&&previous.quiz_version===body.quiz_version&&previous.country_code===country;return reply(same?{status:'duplicate'}:{error:'id-conflict'},same?200:409);}
   let tokenHash=null;
   if(!local){
    if(!env.TURNSTILE_SECRET||!body.turnstile_token)return reply({error:'challenge-required'},403);
    let verified;try{const verification=await verifyFetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:body.turnstile_token,idempotency_key:body.result_id}),signal:AbortSignal.timeout(5000)});verified=await verification.json();}catch{return reply({error:'challenge-unavailable'},503);}
    if(!verified.success||verified.action!=='hero-match'||!origins.some(o=>new URL(o).hostname===verified.hostname))return reply({error:'challenge-failed'},403);
    tokenHash=await sha(body.turnstile_token);
   }
   const timestamp=now().toISOString(),expiry=Math.floor(now().getTime()/1000)+600;
   const batch=[env.DB.prepare('DELETE FROM consumed_tokens WHERE expires_at < ?').bind(Math.floor(now().getTime()/1000))];
   if(tokenHash)batch.push(env.DB.prepare('INSERT INTO consumed_tokens(token_hash,expires_at) VALUES (?,?)').bind(tokenHash,expiry));
   batch.push(env.DB.prepare('INSERT INTO results(result_id,country_code,hero_key,type_key,quiz_version,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(result_id) DO NOTHING').bind(body.result_id,country,body.hero_key,body.type_key,body.quiz_version,timestamp));
   let stored;try{stored=await env.DB.batch(batch);}catch{return reply({error:'duplicate-or-storage'},409);}
   if(!stored.at(-1).meta.changes){const saved=await env.DB.prepare('SELECT hero_key,type_key,quiz_version,country_code FROM results WHERE result_id = ?').bind(body.result_id).first();return reply(saved&&saved.hero_key===body.hero_key&&saved.type_key===body.type_key&&saved.quiz_version===body.quiz_version&&saved.country_code===country?{status:'duplicate'}:{error:'id-conflict'},saved&&saved.hero_key===body.hero_key&&saved.type_key===body.type_key&&saved.quiz_version===body.quiz_version&&saved.country_code===country?200:409);}
   return reply({status:'accepted'},201);
  }catch{return reply({error:'unavailable'},503);}
 },async scheduled(event,env){await env.DB.prepare('DELETE FROM consumed_tokens WHERE expires_at < ?').bind(Math.floor(now().getTime()/1000)).run();}};
}
export default createHeroMatchWorker();
