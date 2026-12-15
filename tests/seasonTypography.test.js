import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createCompetitiveEventView} from '../src/views/competitiveEventView.js';
import {setLanguage} from '../src/i18n/i18n.js';
const now=Date.parse('2026-12-15T01:52:56Z');
const season={active:true,seasonNumber:6,startAt:'2026-12-08T19:00:00Z',verificationStatus:'official',sourceUrl:'https://overwatch.blizzard.com/en-us/news/24316571/',newHeroKey:'hudson',themeNames:{ko:'그림자 추적',en:'Chasing Shadows',ja:'影の行方'},themeColors:{primary:'#b8a5eb',secondary:'#8cbbef',highlight:'#e0e6f4'}};
test('localized seasonal theme and compact UTC clock retain DOM across ticks without restarting text motion',()=>{
 const dom=new JSDOM('<header></header>'),old=globalThis.document;globalThis.document=dom.window.document;
 const host=document.querySelector('header'),view=createCompetitiveEventView(host),data={schemaVersion:1,competitiveSeason:season};
 try{view.setActive(true);for(const lang of ['ko','en','ja']){
  setLanguage(lang);view.render(data,now);assert.equal(host.querySelector('.event-theme').textContent,season.themeNames[lang]);
  const clock=host.querySelector('time'),heading=host.querySelector('strong'),theme=host.querySelector('.event-theme');assert.match(clock.textContent,/06:06:52:56$/);assert.equal(clock.dateTime,season.startAt);
  view.render(data,now+1000);assert.equal(host.querySelector('time'),clock);assert.equal(host.querySelector('strong'),heading);assert.equal(host.querySelector('.event-theme'),theme);assert.match(clock.textContent,/06:06:52:57$/);
  assert.equal(host.firstElementChild.style.getPropertyValue('--season-theme-primary'),'#b8a5eb');
 }
 view.setActive(false);assert.equal(host.firstElementChild.dataset.active,'false');
 }finally{view.destroy();globalThis.document=old;setLanguage('ko');dom.window.close();}
});
test('drive hides seasonal theme then restores it; new season metadata and safe color fallback update together',()=>{
 const dom=new JSDOM('<header></header>'),old=globalThis.document;globalThis.document=dom.window.document;
 const host=document.querySelector('header'),view=createCompetitiveEventView(host),data={schemaVersion:1,competitiveSeason:season,competitiveDrive:{...season,startAt:new Date(now-1000).toISOString(),endAt:new Date(now+1000).toISOString(),endVerification:'official'}};
 try{view.render(data,now);assert(host.querySelector('.live-drive'));assert.equal(host.querySelector('.event-theme'),null);assert.equal(host.querySelector('time').dataset.mode,'countdown');
  view.render(data,now+1000);assert.equal(host.querySelector('.event-theme').textContent,season.themeNames.ko);assert.equal(host.querySelector('time').dataset.mode,'elapsed');
  data.competitiveSeason={...season,seasonNumber:7,newHeroKey:null,themeNames:{ko:'다음 시즌'},themeColors:{primary:'url(https://example.com/)',secondary:'#aabbcc'}};view.render(data,now+2000);
  assert.equal(host.querySelector('.event-theme').textContent,'다음 시즌');assert.equal(host.querySelector('svg').dataset.seasonSymbol,'competitive-trophy');assert.equal(host.firstElementChild.style.getPropertyValue('--season-theme-primary'),'');assert.equal(host.firstElementChild.style.getPropertyValue('--season-theme-secondary'),'#aabbcc');
  data.competitiveSeason={...data.competitiveSeason,themeNames:{},themeColors:{}};view.render(data,now+3000);assert.equal(host.querySelector('.event-theme'),null);
 }finally{view.destroy();globalThis.document=old;dom.window.close();}
});
