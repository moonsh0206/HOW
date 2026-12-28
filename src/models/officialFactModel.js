// Shared by the collector and browser. No speculative translation or balance inference.
export const OFFICIAL_FACT_VERSION='official-source-v3';
const modes=new Set(['live-5v5','live-6v6','stadium']),types=new Set(['buff','nerf','adjustment','bugfix','mixed']),hash=s=>/^[a-f0-9]{64}$/.test(s??'');
export function validFactSource(url,patchId){try{const u=new URL(url);return u.origin==='https://overwatch.blizzard.com'&&/^\/(?:ko-kr|en-us|ja-jp)\/news\/patch-notes\/live\/\d{4}\/\d{2}\/$/.test(u.pathname)&&u.pathname.endsWith('/'+patchId.slice(6,13).replace('-','/')+'/')&&u.hash==='#'+patchId;}catch{return false;}}
export function validateOfficialRecords(records){if(!Array.isArray(records))throw Error('Invalid official fact records');const revisions=new Set();for(const r of records){if(!/^patch-\d{4}-\d{2}-\d{2}$/.test(r.patchId)||r.publishedDate!==r.patchId.slice(6)||!Number.isFinite(Date.parse(r.publishedDate))||r.policyVersion!==OFFICIAL_FACT_VERSION||!hash(r.revision)||revisions.has(r.revision)||!Array.isArray(r.facts)||!Array.isArray(r.systems)||!Array.isArray(r.review)||!Array.isArray(r.excluded)||!Array.isArray(r.sources)||!r.sources.length||!Number.isFinite(Date.parse(r.collectedAt)))throw Error('Invalid official record identity');revisions.add(r.revision);for(const s of r.sources)if(!['ko-kr','en-us','ja-jp'].includes(s.locale)||!hash(s.sourceHash)||!validFactSource(s.sourceUrl,r.patchId))throw Error('Invalid official source');const ids=new Set();for(const [hero,items]of [[true,r.facts],[false,r.systems]])for(const c of items){if(!hash(c.id)||!hash(c.evidenceHash)||ids.has(c.id)||!validFactSource(c.sourceUrl,r.patchId)||!r.sources.some(s=>s.sourceUrl===c.sourceUrl&&s.locale===c.sourceLocale)||c.verificationStatus!=='official-source'||typeof c.evidenceText!=='string'||!c.evidenceText.trim()||c.evidenceText.length>6000||!['ko','en','ja'].includes(c.contentLanguage))throw Error('Invalid official source fact');ids.add(c.id);if(r.localizationPolicy==='official-direct-v1'){if(hero&&typeof c.abilityKey!=='string')throw Error('Missing official ability identity');for(const [lang,entry]of Object.entries(c.texts??{}))if(!r.sources.some(source=>source.locale.startsWith(lang)&&source.sourceUrl===entry.sourceUrl&&source.sourceHash===entry.sourceHash)||!Number.isFinite(Date.parse(entry.collectedAt))||entry.verificationStatus!=='official-source')throw Error('Invalid direct official localization');}if(hero&&(!/^[-a-z0-9]+$/.test(c.heroKey)||!modes.has(c.gameMode)||!c.abilityName||!types.has(c.changeType)||!['classified','pending'].includes(c.directionStatus)||![c.before,c.after].every(v=>v===null||Number.isFinite(v))))throw Error('Invalid hero fact');if(c.texts)for(const [lang,t]of Object.entries(c.texts))if(!['ko','en','ja'].includes(lang)||typeof t.text!=='string'||!t.text||!['ko','en','ja'].includes(t.language))throw Error('Invalid localized source fact');}
 if(r.localizationPolicy==='official-independent-v2'){
  const source=r.sources[0],lang=source.locale.slice(0,2),local=r.localizations?.[lang];
  if(r.sources.length!==1||!source.sourceUrl.includes('/'+source.locale+'/')||!local||
    local.sourceHash!==source.sourceHash||local.sourceUrl!==source.sourceUrl||local.sourceLocale!==source.locale||
    local.collectedAt!==r.collectedAt||!['pending','untranslated','partial','available'].includes(local.status)||
    [...r.facts,...r.systems].some(f=>f.contentLanguage!==lang||f.sourceUrl!==source.sourceUrl||f.sourceLocale!==source.locale)||
    r.facts.some(f=>!f.abilityKey))throw Error('Invalid independent official locale');
 }
 if(r.localizationPolicy==='official-direct-v1')for(const lang of ['ko','en','ja']){const local=r.localizations?.[lang];if(!local||!['missing','untranslated','partial','available'].includes(local.status)||local.status!=='missing'&&(!r.sources.some(source=>source.locale.startsWith(lang)&&source.sourceUrl===local.sourceUrl&&source.sourceHash===local.sourceHash)||!Number.isFinite(Date.parse(local.collectedAt))))throw Error('Invalid official locale metadata');}
 if(r.coverage.facts!==r.facts.length||r.coverage.review!==r.review.length||r.coverage.directionPending!==r.facts.filter(f=>f.directionStatus==='pending').length)throw Error('Official fact coverage mismatch');}return records;}
export function localizedSourceFact(c,language='ko'){const item=c.texts?.[language];return item?.language===language?item:c.contentLanguage===language&&c.sourceLocale?.startsWith(language)?{text:c.evidenceText,heroName:c.heroName,abilityName:c.abilityName,section:c.section,sourceUrl:c.sourceUrl,language}:null;}
export function sourceText(c,language='ko'){return localizedSourceFact(c,language)?.text??null;}
export function sourceLanguage(c,language='ko'){return localizedSourceFact(c,language)?.language??null;}
// Group immutable locale revisions for presentation. Stored facts belong to a single official page.
export function latestOfficialRecords(archive){
 const byId=new Map();
 for(const row of archive?.officialRecords??[]){
  if(row.localizationPolicy!=='official-independent-v2'){byId.set(row.patchId,row);continue;}
  const prior=byId.get(row.patchId),lang=row.sources[0].locale.slice(0,2);
  const locales={...prior?.locales,[lang]:row};
  const valid={...prior?.validLocales};
  // Reuse verified native evidence if the first independent run cannot read that locale.
  if(prior?.localizationPolicy==='official-direct-v1'){
   for(const language of ['ko','en','ja']){
    const metadata=prior.localizations?.[language];
    if(!['available','partial'].includes(metadata?.status))continue;
    const native=items=>items.flatMap(item=>{
     const text=localizedSourceFact(item,language);
     return text?[{...item,evidenceText:text.text,heroName:text.heroName,abilityName:text.abilityName,
      sourceUrl:text.sourceUrl,sourceLocale:metadata.sourceLocale,contentLanguage:language}]:[];
    });
    const facts=native(prior.facts),systems=native(prior.systems);
    valid[language]={...prior,officialTitle:metadata.officialTitle,facts,systems,
     coverage:{...prior.coverage,facts:facts.length,directionPending:facts.filter(f=>f.directionStatus==='pending').length}};
   }
  }
  if(['available','partial'].includes(row.localizations[lang].status))valid[lang]=row;
  const representative=locales.en??locales.ko??locales.ja;
  byId.set(row.patchId,{...representative,locales,validLocales:valid,
   sources:Object.values(locales).flatMap(r=>r.sources),
   localizations:Object.assign({},...Object.values(locales).map(r=>r.localizations)),
   revision:Object.values(locales).map(r=>r.revision).join('.')});
 }
 return [...byId.values()].sort((a,b)=>b.publishedDate.localeCompare(a.publishedDate));
}
export function projectOfficialLocale(record,lang,history=false){
 if(!record?.locales)return record;
 const local=(history&&record.validLocales[lang])||record.locales[lang];
 return {...record,...(local??{}),sources:record.sources,localizations:record.localizations,
  facts:local?.facts??[],systems:local?.systems??[],review:local?.review??[],
  coverage:local?.coverage??{facts:0,review:0,directionPending:0}};
}
export function recordAsPatch(r){const source=r.sources.find(s=>s.locale==='en-us')??r.sources[0],ko=r.sources.find(s=>s.locale==='ko-kr');return {patchId:r.patchId,publishedDate:r.publishedDate,reviewedAt:r.collectedAt.slice(0,10),collectedAt:r.collectedAt,officialTitle:r.officialTitle,sourceUrl:r.facts[0]?.sourceUrl??ko?.sourceUrl??source.sourceUrl,sourceUrlEn:source.sourceUrl,sourceLinks:Object.fromEntries(['ko','en','ja'].map(lang=>[lang,r.localizations?.[lang]?.status==='available'||r.localizations?.[lang]?.status==='partial'?officialRecordLink(r,lang):source.sourceUrl])),type:'balance',summaryKo:`공식 원문 영웅 변경 ${r.facts.length}건 · 방향 판정 보류 ${r.coverage.directionPending}건 · 식별 검토 ${r.review.length}건`,changes:r.facts.map(c=>({...c,verificationStatus:'verified',verificationMethod:'official-source-v3',summaryKo:'공식 원문 · '+c.evidenceText})),systemChanges:r.systems,verificationStatus:'verified',statisticsWindowStatus:'unverified',analysisStatus:r.review.length?'partial':'complete',factCoverage:r.coverage,sourceRecord:true};}

export function officialRecordLink(r,language){return r.localizations?.[language]?.sourceUrl??r.sources.find(s=>s.locale.startsWith(language))?.sourceUrl??r.sources.find(s=>s.locale==='en-us')?.sourceUrl??r.sources[0].sourceUrl;}
