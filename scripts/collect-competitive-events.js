import * as fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {extractOfficialAnnouncements,livePatchBlocks} from './lib/officialPatchParser.js';
const base='https://overwatch.blizzard.com',patchURL=base+'/en-us/news/patch-notes/live/',homeURL=base+'/en-us/';
const hash=value=>createHash('sha256').update(value).digest('hex');
const clean=value=>value.replace(/\s+/g,' ').trim();
const exact=value=>typeof value==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(value)&&Number.isFinite(Date.parse(value));
function explicitTimes(text){
 const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
 const pattern=new RegExp('\\b('+months.join('|')+')\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\s+(?:at\\s+)?(\\d{1,2})(?::(\\d{2}))?\\s*(a\\.?m\\.?|p\\.?m\\.?)?\\s*(UTC|GMT|PST|PDT)\\b','gi');
 return [...text.matchAll(pattern)].flatMap(m=>{const month=months.findIndex(v=>v.toLowerCase()===m[1].toLowerCase()),day=Number(m[2]),year=Number(m[3]),minute=Number(m[5]??0),meridiem=m[6]?.replaceAll('.','').toLowerCase();let hour=Number(m[4]);if(minute>59||hour>23||meridiem&&(hour<1||hour>12))return [];if(meridiem)hour=hour%12+(meridiem==='pm'?12:0);const local=Date.UTC(year,month,day,hour,minute);if(new Date(local).getUTCMonth()!==month||new Date(local).getUTCDate()!==day)return [];return [new Date(local+({PST:8,PDT:7,UTC:0,GMT:0}[m[7].toUpperCase()])*3600000).toISOString()];});
}
const read=async file=>{try{return JSON.parse(await fs.readFile(file,'utf8'));}catch{return null;}};
async function atomic(file,data){await fs.mkdir(path.dirname(file),{recursive:true});const temp=file+'.'+process.pid+'.tmp';try{await fs.writeFile(temp,JSON.stringify(data,null,2)+'\n');await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true});}}
export function inspectCompetitiveSeason(html,previous){
 const announcements=extractOfficialAnnouncements(html,{locale:'en-us',sourceUrl:patchURL}),dom=new JSDOM(html);
 try{for(const entry of announcements.sort((a,b)=>b.publishedDate.localeCompare(a.publishedDate))){
  const block=livePatchBlocks(dom.window.document).find(block=>block.querySelector(':scope > .anchor[id]')?.id===entry.patchId);
  const heading=[...(block?.querySelectorAll('.PatchNotes-sectionTitle')??[])].map(h=>clean(h.textContent)).find(t=>/^Season\s+\d+\s*[:–-]/i.test(t));
  if(heading)return {seasonNumber:Number(heading.match(/Season\s+(\d+)/i)[1]),startDate:entry.publishedDate,sourceUrl:entry.sourceUrl,sourceHash:hash(heading+'|'+entry.publishedDate)};
 }
 const prior=previous?.competitiveSeason;
 if(prior?.verificationStatus==='official'&&Number.isInteger(prior.seasonNumber)&&/^\d{4}-\d\d-\d\d$/.test(prior.startDate??''))return {seasonNumber:prior.seasonNumber,startDate:prior.startDate,sourceUrl:prior.launchSourceUrl??prior.sourceUrl,sourceHash:prior.launchSourceHash};
 throw Error('No verified current season launch');
 }finally{dom.window.close();}
}
export function inspectCompetitiveArticle(html,number,{driveOnly=false}={}){
 const dom=new JSDOM(html),doc=dom.window.document;
 try{
  const title=clean(doc.querySelector('h1')?.textContent??'');if(driveOnly?!/\b(?:Competitive|Team) Drives?\b/i.test(title):!new RegExp('\\bSeason\\s+'+number+'\\b','i').test(title))throw Error('Official season article mismatch');
  const structured=[];
  function visit(value){if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object'){if([].concat(value['@type']??[]).some(t=>/Event$/.test(t)))structured.push(value);if(value['@graph'])visit(value['@graph']);}}
  for(const script of doc.querySelectorAll('script[type="application/ld+json"]'))try{visit(JSON.parse(script.textContent));}catch{}
  const season=structured.find(e=>new RegExp('^(?:Overwatch\\s+)?(?:Competitive\\s+)?Season\\s+'+number+'\\b','i').test(e.name??'')&&!/mini|6v6/i.test(e.name));
  const drive=structured.filter(e=>/\b(?:Competitive|Team) Drives?\b/i.test(e.name??'')&&exact(e.startDate)&&exact(e.endDate)&&Date.parse(e.endDate)>Date.parse(e.startDate)).sort((a,b)=>Date.parse(a.startDate)-Date.parse(b.startDate));
  // Explicit, timezone-qualified <time> elements can supply schedules without JSON-LD.
  const content=doc.querySelector('.article-body')??doc.querySelector('article')??doc.body;
  const rows=[...content.querySelectorAll('p,li')];
  const launchSentence=rows.find(p=>new RegExp('\\bSeason\\s+'+number+'\\s+(?:launches|starts|begins|goes live)\\b','i').test(p.textContent));
  const proseStart=launchSentence?([...launchSentence.querySelectorAll('time[datetime]')].map(t=>t.getAttribute('datetime')).find(exact)??explicitTimes(clean(launchSentence.textContent))[0]):null;
  const seasonTimes=rows.find(p=>new RegExp('\\bSeason\\s+'+number+'\\s+(?:ends|will end)\\b','i').test(p.textContent))?.querySelectorAll('time[datetime]');
  const end=seasonTimes&&[...seasonTimes].map(t=>t.getAttribute('datetime')).find(exact);
  const seasonSentence=rows.find(p=>new RegExp('\\bSeason\\s+'+number+'\\s+(?:ends|will end)\\b','i').test(p.textContent));
  const proseEnd=seasonSentence?explicitTimes(clean(seasonSentence.textContent))[0]:null;
  const driveRows=rows.filter(p=>/\b(?:Competitive|Team) Drives?\b/i.test(p.textContent));
  for(const row of driveRows){let dates=[...row.querySelectorAll('time[datetime]')].map(t=>t.getAttribute('datetime'));if(!dates.length)dates=explicitTimes(clean(row.textContent));if(dates.length===2&&dates.every(exact)&&Date.parse(dates[1])>Date.parse(dates[0]))drive.push({startDate:dates[0],endDate:dates[1]});}
  doc.querySelectorAll('script,style,nav,footer').forEach(e=>e.remove());
  const text=clean(content.textContent);
  const dateNotice=text.match(/(?:Competitive|Team) Drives?[^.!?]{0,100}(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}[-–]\d{1,2}/i)?.[0]??null;
  return {startAt:exact(season?.startDate)?season.startDate:proseStart??null,endAt:exact(season?.endDate)?season.endDate:end??proseEnd??null,drives:drive,dateNotice,sourceHash:hash(title+'|'+text)};
 }finally{dom.window.close();}
}
export async function collectCompetitiveEvents({file='public/data/how-live-events.json',stateFile='.artifacts/competitive-event-http.json',fetcher=fetch,now=Date.now(),apply=false,knownLaunches}={}){
 const previous=await read(file),state=await read(stateFile)??{};
 async function get(url){
  const cached=state[url];if(cached?.retryAt>now)throw Error('Official Retry-After cooldown');
  const r=await fetcher(url,{headers:cached?.etag?{'If-None-Match':cached.etag}:{},signal:AbortSignal.timeout(20000)});
  if(r.status===304&&cached?.body)return cached.body;
  if([429,503].includes(r.status)){const retry=r.headers.get('retry-after');state[url]={...cached,retryAt:/^\d+$/.test(retry??'')?now+Number(retry)*1000:Math.max(now+3600000,Date.parse(retry)||0)};throw Error('Official rate limit');}
  if(!r.ok)throw Error('Official HTTP '+r.status);
  const body=await r.text();state[url]={etag:r.headers.get('etag'),body};return body;
 }
 try{
  const launch=inspectCompetitiveSeason(await get(patchURL),previous),home=new JSDOM(await get(homeURL));let articleURL,driveURLs=[];
  try{const link=[...home.window.document.querySelectorAll('a[href]')].find(a=>new RegExp('\\bSeason\\s+'+launch.seasonNumber+'\\b','i').test(a.textContent)&&/\/news\/\d+\//.test(a.getAttribute('href')));
   if(!link)throw Error('Current official season article unavailable');const href=link.getAttribute('href');articleURL=new URL(href.startsWith('/news/')?'/en-us'+href:href,base).href;
   if(new URL(articleURL).origin!==base)throw Error('Unexpected official article host');
   driveURLs=[...home.window.document.querySelectorAll('a[href]')].filter(a=>/\b(?:Competitive|Team) Drives?\b/i.test(a.textContent)&&/\/news\/\d+\//.test(a.getAttribute('href'))).map(a=>{const href=a.getAttribute('href');return new URL(href.startsWith('/news/')?'/en-us'+href:href,base).href;});
   driveURLs=[...new Set(driveURLs)].filter(url=>new URL(url).origin===base&&url!==articleURL).slice(0,2);
  }finally{home.window.close();}
  const article=inspectCompetitiveArticle(await get(articleURL),launch.seasonNumber),driveSources=[{url:articleURL,data:article}];
  for(const url of driveURLs)driveSources.push({url,data:inspectCompetitiveArticle(await get(url),launch.seasonNumber,{driveOnly:true})});
  const drives=driveSources.flatMap(source=>source.data.drives.map(d=>({...d,sourceUrl:source.url,sourceHash:source.data.sourceHash}))).filter(d=>Date.parse(d.endDate)>now);
  const drive=drives.find(d=>Date.parse(d.startDate)<=now)??drives.sort((a,b)=>Date.parse(a.startDate)-Date.parse(b.startDate))[0];
  const known=(knownLaunches??await read(new URL('./data/competitive-season-starts.json',import.meta.url)))?.[launch.seasonNumber];
  // A dated evidence entry must never leak into another season or a revised launch date.
  const knownStart=known?.startDate===launch.startDate&&exact(known.startAt)?known:null;
  const startAt=article.startAt??knownStart?.startAt??null;
  const startSourceUrls=article.startAt?[articleURL]:knownStart?.sourceUrls??[];
  const featureStart=startAt?Date.parse(startAt):Date.parse(launch.startDate+'T00:00:00Z');
  if(article.endAt&&Date.parse(article.endAt)<=featureStart)throw Error('Official season end precedes launch');
  const candidate={schemaVersion:1,policyVersion:'official-competitive-events-v1',competitiveSeason:{active:true,seasonNumber:launch.seasonNumber,startDate:launch.startDate,themeNames:known?.startDate===launch.startDate?known.themeNames??{}:{},themeColors:known?.startDate===launch.startDate?known.themeColors??{}:{},newHeroKey:known?.startDate===launch.startDate?known.newHeroKey??null:null,themeSourceUrls:known?.startDate===launch.startDate?known.themeSourceUrls??{}:{},startAt,startSourceUrls,startVerification:startAt?'official':'unconfirmed',endAt:article.endAt,endVerification:article.endAt?'official':'unconfirmed',featuredUntil:new Date(featureStart+3*86400000).toISOString(),verificationStatus:'official',sourceUrl:articleURL,sourceHash:article.sourceHash,launchSourceUrl:launch.sourceUrl,launchSourceHash:launch.sourceHash},competitiveDrive:drive?{active:true,startAt:drive.startDate,endAt:drive.endDate,endVerification:'official',verificationStatus:'official',sourceUrl:drive.sourceUrl,sourceHash:drive.sourceHash}:{active:false,sourceUrl:articleURL,dateNotice:article.dateNotice,endVerification:'unconfirmed'}};
  const comparable=previous?{...previous}:null;if(comparable)delete comparable.checkedAt;
  const changed=JSON.stringify(comparable)!==JSON.stringify(candidate);
  if(apply&&changed)await atomic(file,{...candidate,checkedAt:new Date(now).toISOString()});
  return {changed,status:'verified',season:launch.seasonNumber,seasonEndConfirmed:!!article.endAt,driveExactSchedule:!!drive,candidate:apply?undefined:candidate};
 }catch(error){return {changed:false,status:'preserved-on-error',error:error.message};}
 finally{if(apply)await atomic(stateFile,state);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){const r=await collectCompetitiveEvents({apply:process.argv.includes('--apply')});console.log(JSON.stringify(r,null,2));await atomic('.artifacts/competitive-event-collection-report.json',{checkedAt:new Date().toISOString(),...r});if(r.status==='preserved-on-error')process.exitCode=1;if(process.env.GITHUB_OUTPUT)await fs.appendFile(process.env.GITHUB_OUTPUT,'changed='+r.changed+'\n');}
