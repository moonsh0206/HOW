import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeroModel} from '../src/models/heroModel.js';
import {heroMetaTrends,comparableMetaPoints} from '../src/models/heroMetaTrendModel.js';
import {appendDailyLight,emptyDailyLight} from '../src/models/dailyLightModel.js';
import {originalProvenance} from '../src/models/statisticsProvenance.js';
import {DEFAULT_FILTERS} from '../src/models/statisticsModel.js';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {createInsightView} from '../src/views/insightView.js';
import {heroMetaTrendCell} from '../src/views/heroMetaTrendView.js';
import {hotComparisonData,renderHotWorkspace} from '../src/views/hotWorkspaceView.js';
import {createHeroView} from '../src/views/heroView.js';

const heroes=['tank','damage','support'].flatMap(role=>Array.from({length:4},(_,i)=>({key:`${role}-${i}`,name:`${role} ${i}`,role})));
const filters={...DEFAULT_FILTERS,division:'diamond'};
const snapshot=(date,scope=filters,offset=0)=>({filters:scope,provenance:originalProvenance(scope),records:heroes.map((hero,i)=>({hero:hero.key,winRate:48+i+offset,pickRate:5+i,banRate:1+i/2})),fetchedAt:`${date}T01:00:00.000Z`,observationStart:`${date}T01:00:00.000Z`,source:'fixture',patch:null,statisticsWindow:'unverified-patch-window'});

test('quick favorites and hidden picks filter the real selection without changing cohort filters',()=>{
 const model=createHeroModel([heroes[0].key]);model.state.heroes=heroes;model.state.statsFilters={...filters};
 model.state.statistics=snapshot('2026-12-30');model.state.statsStatus='ready';
 const before={...model.state.statsFilters};model.state.quickView='favorites';
 assert.deepEqual(model.listSelection().heroes.map(h=>h.key),[heroes[0].key]);
 model.state.quickView='gems';assert(model.listSelection().heroes.every(hero=>hero.statistics&&hero.role===heroes.find(h=>h.key===hero.key).role));
 const previous=snapshot('2026-12-28'),current=snapshot('2026-12-30');current.records[1].winRate+=1;current.records[1].pickRate+=1;
 model.state.previousSnapshot={...previous,collectedAt:previous.fetchedAt};model.state.statistics=current;model.state.quickView='hot';
 assert.deepEqual(model.listSelection().heroes.map(hero=>hero.key),[heroes[1].key]);
 assert.deepEqual(model.state.statsFilters,before);
});

test('seven KST calendar days use only a matching roster, cohort, and real stored rates',()=>{
 const model=createHeroModel();model.state.heroes=heroes;model.state.statsFilters={...filters};
 let daily=emptyDailyLight();
 for(const date of ['2026-12-23','2026-12-24','2026-12-28','2026-12-29','2026-12-30'])daily=appendDailyLight(daily,snapshot(date),heroes,{now:Date.parse('2026-12-30T02:00:00Z')});
 daily=appendDailyLight(daily,snapshot('2026-12-30',{...filters,region:'europe'},10),heroes,{now:Date.parse('2026-12-30T02:00:00Z')});
 model.state.dailyRankArchive={daily};const trends=heroMetaTrends(model,{now:Date.parse('2026-12-30T12:00:00Z')});
 assert.deepEqual(trends.get(heroes[0].key).map(point=>point.date),['2026-12-24','2026-12-28','2026-12-29','2026-12-30']);
 assert(trends.get(heroes[0].key).every(point=>Number.isFinite(point.score)));
 assert.equal(comparableMetaPoints(trends.get(heroes[0].key)[0],trends.get(heroes[0].key)[1]),false);
 assert.equal(comparableMetaPoints(trends.get(heroes[0].key)[2],trends.get(heroes[0].key)[3]),true);
 model.state.statsFilters={...filters,region:'europe'};
 assert.deepEqual(heroMetaTrends(model,{now:Date.parse('2026-12-30T12:00:00Z')}).get(heroes[0].key).map(point=>point.date),['2026-12-30']);
 model.state.heroes=heroes.slice(1);assert.equal(heroMetaTrends(model,{now:Date.parse('2026-12-30T12:00:00Z')}).size,0);
});

test('a change in patch or collection window never joins two trend points',()=>{
 const a={date:'2026-12-29',patch:'p1',window:'w1',provenance:'v1'};
 assert.equal(comparableMetaPoints(a,{...a,date:'2026-12-30',patch:'p2'}),false);
 assert.equal(comparableMetaPoints(a,{...a,date:'2026-12-30',window:'w2'}),false);
});

test('the single patch note precedes role navigation and quick views, including mobile layout',()=>{
 const dom=new JSDOM(readFileSync(new URL('../index.html',import.meta.url),'utf8'),{url:'http://localhost/#heroes'});
 const oldWindow=globalThis.window,oldDocument=globalThis.document;
 try{
  globalThis.window=dom.window;globalThis.document=dom.window.document;
  Object.defineProperty(dom.window,'innerWidth',{value:390,configurable:true});
  const view=createInsightView({patchModel:{current:()=>null}}),rail=document.querySelector('.hero-workspace-rail');
  assert.equal(document.querySelectorAll('#current-patch-note').length,1);
  assert.equal(rail.querySelector('#current-patch-note')?.parentElement?.id,'hero-rail-patch');
  assert(rail.querySelector('#current-patch-note').compareDocumentPosition(rail.querySelector('.rail-role-filters'))&dom.window.Node.DOCUMENT_POSITION_FOLLOWING);
  assert(rail.querySelector('.rail-role-filters').compareDocumentPosition(rail.querySelector('.hero-quick-views'))&dom.window.Node.DOCUMENT_POSITION_FOLLOWING);
  assert.equal(document.querySelector('.sidebar #current-patch-note'),null);view.destroy();
 }finally{globalThis.window=oldWindow;globalThis.document=oldDocument;dom.window.close();}
});

test('HOT comparison uses stored previous rates and omits unavailable ban rates',()=>{
 const dom=new JSDOM('<!doctype html><html><body><div id="hot"></div></body></html>'),prior=globalThis.document;globalThis.document=dom.window.document;
 try{
  const hero={key:'genji',name:'Genji',role:'damage',statistics:{winRate:53,pickRate:8,banRate:2}};
  const previous={records:[{hero:'genji',winRate:52,pickRate:7,banRate:null}]};
  assert.deepEqual(hotComparisonData(hero,previous).map(metric=>metric.key),['winRate','pickRate']);
  const host=document.querySelector('#hot');renderHotWorkspace(host,{heroes:[hero],previousAt:'2026-12-28T01:00:00Z',currentAt:'2026-12-30T01:00:00Z'},previous,new Set(['genji']));
  assert.equal(host.querySelectorAll('.hot-workspace-card').length,1);
  assert.equal(host.querySelector('a').getAttribute('href'),'#/heroes/genji');
  assert.equal(host.querySelector('svg polygon.hot-before, svg polygon.hot-after'),null);
  assert.match(host.textContent,/52\.0% → 53\.0%/);
  assert.match(host.textContent,/7\.0% → 8\.0%/);
  assert.equal(host.querySelectorAll('dt').length,2);
  assert.equal(host.querySelectorAll('.hot-delta-band.is-up').length,2);
  assert.equal(host.querySelectorAll('.hot-metric-row.is-up .hot-metric-delta').length,2);
  previous.records[0].banRate=1;renderHotWorkspace(host,{heroes:[hero],previousAt:'2026-12-28T01:00:00Z',currentAt:'2026-12-30T01:00:00Z'},previous,new Set(['genji']));
  assert.equal(host.querySelectorAll('svg polygon.hot-before,svg polygon.hot-after').length,2);
  assert.equal(host.querySelectorAll('.hot-delta-band').length,3);
  assert.match(host.textContent,/1\.0% → 2\.0%/);
  previous.records[0].banRate=2;renderHotWorkspace(host,{heroes:[hero],previousAt:'2026-12-28T01:00:00Z',currentAt:'2026-12-30T01:00:00Z'},previous,new Set(['genji']));
  assert.equal(host.querySelectorAll('.hot-delta-band').length,2);
  assert.equal(host.querySelectorAll('.hot-metric-row.is-flat').length,1);
 }finally{globalThis.document=prior;dom.window.close();}
});

test('HOT quick view replaces the table, while roster counts and other views remain available',()=>{
 const dom=new JSDOM(readFileSync(new URL('../index.html',import.meta.url),'utf8'),{url:'http://localhost/#heroes'});
 const prior={document:globalThis.document,window:globalThis.window};globalThis.document=dom.window.document;globalThis.window=dom.window;
 try{
  const model=createHeroModel();model.state.heroes=heroes;model.state.statsFilters={...filters};model.state.status='ready';model.state.statsStatus='ready';
  const previous=snapshot('2026-12-28'),current=snapshot('2026-12-30');current.records[1].winRate+=1;current.records[1].pickRate+=1;
  model.state.previousSnapshot={...previous,collectedAt:previous.fetchedAt};model.state.statistics=current;model.state.quickView='hot';
  const view=createHeroView();view.render(model);
  assert.equal(document.querySelector('#table-wrap').hidden,true);
  assert.equal(document.querySelector('#hot-workspace').hidden,false);
  assert.deepEqual([...document.querySelectorAll('#hot-workspace .hot-workspace-card')].map(card=>card.getAttribute('href')),[`#/heroes/${heroes[1].key}`]);
  assert.equal(document.querySelector('#hot-workspace .hot-workspace-card').classList.contains('hero-role-enter'),false);
  assert.equal(document.querySelector('.rail-role-filters [data-role=all] .rail-role-count').textContent,'12');
  assert.equal(document.querySelector('.rail-role-filters [data-role=damage] .rail-role-count').textContent,'4');
  model.state.quickView='all';view.render(model);
  assert.equal(document.querySelector('#table-wrap').hidden,false);
  assert.equal(document.querySelector('#hot-workspace').hidden,true);
  assert(document.querySelector('#hero-rows tr').classList.contains('hero-role-enter'));
  view.render(model);
  assert.equal(document.querySelector('#hero-rows tr').classList.contains('hero-role-enter'),false);
  model.state.quickView='hot';view.render(model);
  assert(document.querySelector('#hot-workspace .hot-workspace-card').classList.contains('hero-role-enter'));
  model.state.quickView='all';model.state.role='tank';view.render(model);
  assert(document.querySelector('#hero-rows tr').classList.contains('hero-role-enter'));
 }finally{globalThis.document=prior.document;globalThis.window=prior.window;dom.window.close();}
});

test('trend cell exposes actual dates to keyboard and withholds a line when history is insufficient',()=>{
 const dom=new JSDOM('<!doctype html><html><body></body></html>'),prior=globalThis.document;globalThis.document=dom.window.document;
 try{
  const points=[{date:'2026-12-29',score:80,patch:null,window:'w',provenance:'v'},{date:'2026-12-30',score:81,patch:null,window:'w',provenance:'v'}];
  const cell=heroMetaTrendCell(points,'Genji');assert.equal(cell.querySelectorAll('.meta-trend-line').length,1);assert.equal(cell.querySelectorAll('.meta-trend-last').length,1);
  assert.match(cell.querySelector('summary').getAttribute('aria-label'),/2026-12-29 80\.0/);assert.equal(cell.querySelectorAll('.meta-trend-history li').length,2);
  assert.equal(cell.querySelector('.meta-trend-reference').textContent,'12.29 80.0');
  assert.equal(cell.querySelector('.meta-trend-delta').textContent,'+1.0');
  assert.equal(cell.querySelectorAll('.meta-trend-baseline').length,1);
  const disconnected=heroMetaTrendCell([...points,{date:'2027-01-01',score:86,patch:null,window:'w',provenance:'v'}],'Genji');
  assert.equal(disconnected.querySelector('.meta-trend-comparison').textContent,'기록 부족');
  const insufficient=heroMetaTrendCell(points.slice(0,1),'Genji');assert.equal(insufficient.querySelector('svg'),null);
 }finally{globalThis.document=prior;dom.window.close();}
});
