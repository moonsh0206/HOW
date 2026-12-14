import {syncOfficialHeroRegistry} from './lib/officialHeroRoster.js';
﻿import * as fs from 'node:fs/promises';import {dirname,resolve} from 'node:path';import {randomUUID} from 'node:crypto';import {extractOfficialFacts} from './lib/officialFactParser.js';import {digest,extractOfficialAnnouncements} from './lib/officialPatchParser.js';import {OFFICIAL_FACT_POLICY} from './lib/officialFactRules.js';import {normalizeOfficialPatches} from '../src/models/officialPatchModel.js';
export async function collectOfficialPatchFacts({apply=false,target=resolve('public/data/patches/notes.json'),report,fetcher=globalThis.fetch,io=fs,httpStateFile=null,now=()=>new Date().toISOString()}={}){
 if(report&&resolve(report)===resolve(target))throw Error('Report path collision');const existing=JSON.parse(await io.readFile(target,'utf8'));normalizeOfficialPatches(existing);let heroes=JSON.parse(await fs.readFile(new URL('../src/data/patchHeroNames.json',import.meta.url),'utf8')),errors=[],pages=[],requests=[],pageCache=new Map();let registry=existing.heroRegistry??[],officialNames=existing.officialHeroNames??[];heroes=[...heroes,...officialNames.map(h=>({key:h.key,name:h.names.ko,nameEn:h.names.en,nameJa:h.names.ja}))];
 let httpState={};if(httpStateFile)try{httpState=JSON.parse(await io.readFile(httpStateFile,'utf8'));}catch{}
 const saveHTTP=async()=>{if(httpStateFile){await io.mkdir(dirname(httpStateFile),{recursive:true});await io.writeFile(httpStateFile,JSON.stringify(httpState));}};
 async function get(url){const cached=httpState[url],clock=Date.parse(now());if(cached?.until>clock)throw Error('Official Retry-After cooldown until '+new Date(cached.until).toISOString());requests.push(url);const headers={};if(cached?.etag)headers['If-None-Match']=cached.etag;else if(cached?.modified)headers['If-Modified-Since']=cached.modified;const r=await fetcher(url,{headers,signal:AbortSignal.timeout(20000)});if(r.status===304&&cached?.body){pageCache.set(url,cached.body);return cached.body;}if([429,503].includes(r.status)){const raw=r.headers?.get('retry-after'),until=/^\d+$/.test(raw??'')?clock+Number(raw)*1000:Date.parse(raw??'');if(Number.isFinite(until)&&until>clock){httpState[url]={...cached,until};await saveHTTP();}}if(!r.ok)throw Error('Official HTTP '+r.status+(r.headers?.get('retry-after')?' Retry-After='+r.headers.get('retry-after'):''));const html=await r.text();if(html.length>2000000)throw Error('Official page too large');httpState[url]={body:html,etag:r.headers?.get('etag')??null,modified:r.headers?.get('last-modified')??null};await saveHTTP();pageCache.set(url,html);return html;}
 const parse=(html,options)=>{try{return extractOfficialFacts(html,options);}catch(error){errors.push({locale:options.locale,url:options.sourceUrl,error:error.message});return extractOfficialAnnouncements(html,options).map(meta=>({...meta,policyVersion:OFFICIAL_FACT_POLICY,facts:[],systems:[],excluded:[],review:[{reason:'detail-parser',evidenceText:'Detail parser requires review'}]}));}};
 for(const locale of ['en-us','ko-kr','ja-jp']){const url=`https://overwatch.blizzard.com/${locale}/news/patch-notes/live/`;try{const parsed=parse(await get(url),{locale,sourceUrl:url,heroes});pages.push({locale,url,patches:parsed});}catch(e){errors.push({locale,url,error:e.message});}}
 if(!pages.length)throw Error('All official sources unavailable');
 const records=[...(existing.officialRecords??[])];const latest=pages.flatMap(p=>p.patches);if(!latest.length)throw Error("Official patch identity missing; parser review required");const previousFor=p=>records.findLast(r=>r.patchId===p.patchId&&r.localizationPolicy==='official-independent-v2'&&r.sources[0].locale===p.locale);
 const unchanged=latest.every(p=>previousFor(p)?.sources[0].sourceHash===p.sourceHash);
 const grouped=new Map();if(!unchanged){try{registry=await syncOfficialHeroRegistry({get,known:heroes,previous:registry,onRoster:rows=>{officialNames=rows;}});}catch(e){errors.push({scope:'hero-registry',error:e.message});}heroes=[...heroes,...officialNames.map(h=>({key:h.key,name:h.names.ko,nameEn:h.names.en,nameJa:h.names.ja})),...registry.map(h=>({key:h.key,name:h.names.ko,nameEn:h.names.en,nameJa:h.names.ja}))];for(const page of pages){const months=[...new Set([...page.patches.map(p=>p.publishedDate.slice(0,7)),...existing.patches.map(p=>p.publishedDate.slice(0,7)).sort().reverse().slice(0,2)])].slice(0,3);for(const month of months){const url=page.url+month.replace('-','/')+'/';try{const parsed=parse(await get(url),{locale:page.locale,sourceUrl:url,heroes});for(const p of parsed){if(!grouped.has(p.patchId))grouped.set(p.patchId,[]);grouped.get(p.patchId).push(p);}}catch(e){errors.push({locale:page.locale,url,error:e.message});}}}}
 const added=[];
 for(const [patchId,pages] of grouped){
  for(const page of pages){
   const prior=previousFor(page);
   if(prior?.sources[0].sourceHash===page.sourceHash)continue;
   const lang=page.locale.slice(0,2);
   const facts=page.facts.filter(f=>f.contentLanguage===lang);
   const systems=page.systems.filter(f=>f.contentLanguage===lang);
   const review=page.review;
   const broken=review.some(f=>f.reason==='detail-parser');
   const status=broken?'pending':!(facts.length+systems.length)?'untranslated':
    facts.length+systems.length<page.facts.length+page.systems.length?'partial':'available';
   const source={locale:page.locale,sourceUrl:page.sourceUrl,sourceHash:page.sourceHash};
   const collectedAt=now();
   const revision=digest(JSON.stringify([OFFICIAL_FACT_POLICY,'official-independent-v2',patchId,source,prior?.revision]));
   records.push({patchId,publishedDate:page.publishedDate,officialTitle:page.officialTitle,
    policyVersion:OFFICIAL_FACT_POLICY,localizationPolicy:'official-independent-v2',revision,collectedAt,
    sources:[source],localizations:{[lang]:{status,officialTitle:page.officialTitle,sourceLocale:page.locale,
     sourceUrl:page.sourceUrl,sourceHash:page.sourceHash,collectedAt}},facts,systems,review,excluded:page.excluded,
    coverage:{facts:facts.length,review:review.length,directionPending:facts.filter(f=>f.directionStatus==='pending').length,excluded:page.excluded.length}});
   if(!added.includes(patchId))added.push(patchId);
  }
 }
 const archive={...existing,...(officialNames.length?{officialHeroNames:officialNames}:{}),...(registry.length?{heroRegistry:registry}:{}),...(records.length?{officialRecords:records}:{})};normalizeOfficialPatches(archive);const changed=JSON.stringify(archive)!==JSON.stringify(existing);
 if(apply&&changed){await io.mkdir(dirname(target),{recursive:true});const tmp=target+'.'+randomUUID()+'.tmp';try{await io.writeFile(tmp,JSON.stringify(archive,null,2)+'\n',{flag:'wx'});normalizeOfficialPatches(JSON.parse(await io.readFile(tmp,'utf8')));if(JSON.stringify(JSON.parse(await io.readFile(target,'utf8')))!==JSON.stringify(existing))throw Error('Concurrent archive update');await io.rename(tmp,target);}finally{try{await io.unlink(tmp);}catch(e){if(e.code!=='ENOENT')throw e;}}}
 const independent=new Set(records.filter(r=>r.localizationPolicy==='official-independent-v2').map(r=>r.patchId));
 const activeRecords=[...new Map(records.map(r=>[r.patchId+(r.localizationPolicy==='official-independent-v2'?r.sources[0].locale:''),r])).values()].filter(r=>!independent.has(r.patchId)||r.localizationPolicy==='official-independent-v2');
 const pending=[...new Set(activeRecords.filter(r=>r.review.length).map(r=>r.patchId))];
 const result={applied:apply&&changed,detected:[...new Set(latest.map(p=>p.patchId))],added,updated:[],skipped:unchanged?latest.map(p=>p.patchId):[],pending,pendingChanges:activeRecords.reduce((n,r)=>n+r.review.length,0),pendingSystemChanges:0,pendingPatches:pending.length,heroChanges:activeRecords.reduce((n,r)=>n+r.facts.length,0),systemChanges:activeRecords.reduce((n,r)=>n+r.systems.length,0),requests:requests.length,sourceErrors:errors,unchanged,coverage:activeRecords.map(r=>({patchId:r.patchId,locale:r.localizationPolicy==='official-independent-v2'?r.sources[0].locale:null,...r.coverage}))};if(report){await io.mkdir(dirname(report),{recursive:true});await io.writeFile(report,JSON.stringify({checkedAt:now(),...result},null,2)+'\n');}return result;
}
