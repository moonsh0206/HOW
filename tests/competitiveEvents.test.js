import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {liveEvent,eventCountdown,eventElapsed} from '../src/models/dashboardLiveModel.js';
import {createCompetitiveEventView} from '../src/views/competitiveEventView.js';
import {collectCompetitiveEvents,inspectCompetitiveArticle} from '../scripts/collect-competitive-events.js';
import {setLanguage} from '../src/i18n/i18n.js';
const now=Date.parse('2026-12-15T01:00:00Z'),sourceUrl='https://overwatch.blizzard.com/en-us/news/123/season-6/';
const season={active:true,seasonNumber:6,startDate:'2026-12-08',startAt:'2026-12-08T19:00:00Z',featuredUntil:'2026-12-11T00:00:00Z',endAt:'2027-02-01T19:00:00Z',endVerification:'official',verificationStatus:'official',sourceUrl};
const drive={active:true,startAt:'2026-12-15T00:00:00Z',endAt:'2026-12-15T01:00:01Z',endVerification:'official',verificationStatus:'official',sourceUrl};
test('a verified season remains visible without an invented end, while exact verified ends count down',()=>{
 const data={schemaVersion:1,competitiveSeason:{...season,endAt:null,endVerification:'unconfirmed'}};
 assert.equal(liveEvent(data,now).seasonNumber,6);assert.equal(liveEvent(data,now).endAt,null);assert.equal(liveEvent(data,now).featured,false);
 assert.equal(liveEvent({...data,competitiveSeason:{...season,endVerification:'unconfirmed'}},now).endAt,null);
 assert.equal(liveEvent({...data,competitiveSeason:season},now).endAt,season.endAt);
 assert.equal(liveEvent({...data,competitiveSeason:{...season,verificationStatus:'review'}},now),null);
 assert.equal(liveEvent({...data,competitiveSeason:{...season,sourceUrl:'https://example.com/'}},now),null);
 assert.equal(liveEvent({...data,competitiveSeason:season},Date.parse(season.endAt)),null);
 assert.equal(liveEvent({...data,competitiveSeason:{...season,featuredUntil:'2026-12-16T00:00:00Z'}},now).featured,true);
 assert.deepEqual(eventCountdown('2026-12-16T02:02:03Z',now),{days:'01',hours:'01',minutes:'02',seconds:'03'});
});
test('drive expiry returns to the season in place; second ticks do not recreate the visual layer',()=>{
 const dom=new JSDOM('<header></header>'),old=globalThis.document;globalThis.document=dom.window.document;
 const host=document.querySelector('header'),view=createCompetitiveEventView(host),data={schemaVersion:1,competitiveSeason:season,competitiveDrive:drive};
 try{view.setActive(true);view.render(data,now);const before=host.querySelector('.live-drive');assert(before);assert.equal(before.dataset.active,'true');view.render(data,now+500);assert.equal(host.querySelector('.live-drive'),before);
 view.render(data,now+1000);assert(host.querySelector('.live-season'));const steady=host.firstElementChild;view.render(data,now+2000);assert.equal(host.firstElementChild,steady);
 for(const lang of ['ko','en','ja']){setLanguage(lang);view.render(data,now+2000);assert(host.querySelector('strong').textContent.includes('6'));assert(host.querySelector('time').textContent.includes('초')||lang!=='ko');}
 view.render({schemaVersion:1,competitiveSeason:{...season,startAt:null,endAt:null}},now);assert.equal(host.querySelector('time').hasAttribute('datetime'),false);
 view.setActive(false);assert.equal(host.firstElementChild.dataset.active,'false');
 }finally{view.destroy();setLanguage('ko');globalThis.document=old;dom.window.close();}
});
const patch='<div class="PatchNotes-patch PatchNotes-live"><div class="anchor" id="patch-2026-12-08"></div><h3 class="PatchNotes-patchTitle">Overwatch Retail Patch Notes – December 8, 2026</h3><h4 class="PatchNotes-sectionTitle">Season 6: Chasing Shadows</h4></div>';
const home='<a href="/news/123/season-6/">Overwatch Season 6</a>';
const article=(events=[])=>'<h1>Overwatch Season 6</h1><p>Team Drives are back from January 14-17!</p><script type="application/ld+json">'+JSON.stringify(events)+'</script>';
test('elapsed clock uses exact UTC duration including seconds, never a local date or guessed start',()=>{
 assert.deepEqual(eventElapsed(season.startAt,now),{days:'06',hours:'06',minutes:'00',seconds:'00'});
 assert.deepEqual(eventElapsed(season.startAt,now+90300),{days:'06',hours:'06',minutes:'01',seconds:'30'});
 assert.deepEqual(eventElapsed('2026-12-08T11:00:00-08:00',now),eventElapsed(season.startAt,now));
 for(const start of [null,'invalid','2026-12-08','2026-12-08T19:00:00','2027-01-01T00:00:00Z'])assert.equal(eventElapsed(start,now),null);
});
test('launch prose accepts explicit PST and PDT, while an ambiguous PT launch has no invented hour',()=>{
 const start=text=>inspectCompetitiveArticle('<h1>Overwatch Season 6</h1><p>Season 6 launches '+text+'</p>',6).startAt;
 assert.equal(start('December 8, 2026 at 11:00 a.m. PST.'),'2026-12-08T19:00:00.000Z');
 assert.equal(start('July 8, 2026 at 11:00 a.m. PDT.'),'2026-07-08T18:00:00.000Z');
 assert.equal(start('December 8, 2026 at 11:00 a.m. PT.'),null);
});
test('verified launch evidence is date scoped; new official timestamps override it and the next season cannot inherit it',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'how-launch-')),file=path.join(dir,'events.json'),stateFile=path.join(dir,'http.json');
 let content=article(),number=6;
 const fetcher=async url=>new Response((url.includes('patch-notes')?patch:url.endsWith('/en-us/')?home:content).replaceAll('Season 6','Season '+number));
 try{
  let r=await collectCompetitiveEvents({file,stateFile,fetcher,now});assert.equal(r.candidate.competitiveSeason.startAt,season.startAt);assert.equal(r.candidate.competitiveSeason.startSourceUrls.length,2);
  content=article([{'@type':'Event',name:'Overwatch Season 6',startDate:'2026-12-08T20:00:00Z'}]);r=await collectCompetitiveEvents({file,stateFile,fetcher,now});assert.equal(r.candidate.competitiveSeason.startAt,'2026-12-08T20:00:00Z');assert.equal(r.candidate.competitiveSeason.startSourceUrls.length,1);
  content=article();number=7;r=await collectCompetitiveEvents({file,stateFile,fetcher,now});assert.equal(r.candidate.competitiveSeason.startAt,null);assert.equal(r.candidate.competitiveSeason.startVerification,'unconfirmed');
  number=6;r=await collectCompetitiveEvents({file,stateFile,fetcher,now,knownLaunches:{6:{startDate:'2026-12-09',startAt:season.startAt}}});assert.equal(r.candidate.competitiveSeason.startAt,null);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('only explicit dated timezones yield exact schedules; date-only or ambiguous PT stays unconfirmed',()=>{
 const exact=inspectCompetitiveArticle('<h1>Overwatch Season 6</h1><p>Season 6 ends on February 1, 2027 at 11:00 a.m. PST.</p><p>Competitive Drive runs January 14, 2027 at 11:00 a.m. PST through January 17, 2027 at 11:00 a.m. PST.</p>',6);
 assert.equal(exact.endAt,'2027-02-01T19:00:00.000Z');assert.equal(exact.drives[0].startDate,'2027-01-14T19:00:00.000Z');
 assert.equal(inspectCompetitiveArticle('<h1>Overwatch Season 6</h1><p>Season 6 ends on February 1, 2027 at 11:00 a.m. PT.</p>',6).endAt,null);
 assert.equal(inspectCompetitiveArticle(article(),6).endAt,null);assert.equal(inspectCompetitiveArticle(article(),6).drives.length,0);
});
test('official collection keeps date-only notices pending, accepts exact event metadata, follows revisions, and preserves files on failure',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'how-competitive-')),file=path.join(dir,'events.json'),stateFile=path.join(dir,'http.json');let body=article();
 const fetcher=async url=>new Response(url.includes('patch-notes')?patch:url.endsWith('/en-us/')?home:body,{headers:{etag:'"official"'}});
 try{
  const first=await collectCompetitiveEvents({file,stateFile,now,apply:true,fetcher});assert(first.changed);assert.equal(first.season,6);assert.equal(first.seasonEndConfirmed,false);
  const initial=JSON.parse(await fs.readFile(file,'utf8'));assert.equal(initial.competitiveSeason.endAt,null);assert.equal(initial.competitiveDrive.active,false);assert.match(initial.competitiveDrive.dateNotice,/January 14-17/);
  assert.equal((await collectCompetitiveEvents({file,stateFile,now:now+1000,apply:true,fetcher})).changed,false);
  body=article([{'@type':'Event',name:'Overwatch Season 6',startDate:'2026-12-08T19:00:00Z',endDate:season.endAt},{'@type':'Event',name:'Competitive Drive',startDate:drive.startAt,endDate:drive.endAt}]);
  const next=await collectCompetitiveEvents({file,stateFile,now,apply:true,fetcher});assert(next.changed);assert(next.seasonEndConfirmed);assert(next.driveExactSchedule);
  const updated=JSON.parse(await fs.readFile(file,'utf8'));assert.equal(liveEvent(updated,now).kind,'drive');
  body=body.replace('2027-02-01T19:00:00Z','2027-02-02T19:00:00Z');assert((await collectCompetitiveEvents({file,stateFile,now,apply:true,fetcher})).changed);assert.equal(JSON.parse(await fs.readFile(file,'utf8')).competitiveSeason.endAt,'2027-02-02T19:00:00Z');
  const before=await fs.readFile(file,'utf8');const error=await collectCompetitiveEvents({file,stateFile,now,apply:true,fetcher:async()=>new Response('error',{status:503,headers:{'retry-after':'3600'}})});assert.equal(error.changed,false);assert.equal(await fs.readFile(file,'utf8'),before);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
