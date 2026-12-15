import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {seasonSymbolKey} from '../src/data/seasonSymbols.js';
import {createSeasonSymbol} from '../src/views/seasonSymbol.js';
import {createCompetitiveEventView} from '../src/views/competitiveEventView.js';
test('season and hero metadata resolve only registered emblems, with a non-diamond default',()=>{
 assert.equal(seasonSymbolKey({seasonNumber:6}),'hudson-insignia');assert.equal(seasonSymbolKey({seasonNumber:7,newHeroKey:'hudson'}),'hudson-insignia');
 for(const value of [{seasonNumber:7},{newHeroKey:'unknown'},{newHeroKey:'toString'},{}])assert.equal(seasonSymbolKey(value),'competitive-trophy');
 const dom=new JSDOM();try{const svg=createSeasonSymbol({seasonNumber:6},dom.window.document);assert.equal(svg.namespaceURI,'http://www.w3.org/2000/svg');assert.equal(svg.dataset.seasonSymbol,'hudson-insignia');assert.equal(svg.getAttribute('aria-hidden'),'true');assert.equal(svg.getAttribute('viewBox'),'0 0 40 40');assert(svg.querySelectorAll('path').length>=4);assert.equal(svg.querySelector('image'),null);assert.equal(svg.textContent,'');assert.equal(createSeasonSymbol({},dom.window.document).dataset.seasonSymbol,'competitive-trophy');}finally{dom.window.close();}
});
test('season and drive share the registered abstract umbrella emblem and retain it across countdown ticks',()=>{
 const dom=new JSDOM('<header></header>'),old=globalThis.document;globalThis.document=dom.window.document;
 const host=document.querySelector('header'),view=createCompetitiveEventView(host),now=Date.parse('2026-12-15T01:00:00Z');
 const season={active:true,seasonNumber:6,startDate:'2026-12-08',verificationStatus:'official',sourceUrl:'https://overwatch.blizzard.com/en-us/news/123/season/'};
 const data={schemaVersion:1,competitiveSeason:season};
 try{view.render(data,now);assert.equal(host.querySelector('svg').dataset.seasonSymbol,'hudson-insignia');assert(!/[◆◈]/.test(host.textContent));data.competitiveDrive={...season,startAt:new Date(now-1000).toISOString(),endAt:new Date(now+3000).toISOString(),endVerification:'official'};view.render(data,now);const symbol=host.querySelector('.live-drive svg');assert.equal(symbol.dataset.seasonSymbol,'hudson-insignia');view.render(data,now+1000);assert.equal(host.querySelector('svg'),symbol);view.render(data,now+3000);assert.equal(host.querySelector('.live-season svg').dataset.seasonSymbol,'hudson-insignia');}
 finally{view.destroy();globalThis.document=old;dom.window.close();}
});
