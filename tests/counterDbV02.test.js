import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import db from '../src/data/counterDbV02.json' with {type:'json'};
import roster from '../docs/research/phase3/hero-roster.json' with {type:'json'};
import notes from '../public/data/patches/notes.json' with {type:'json'};
import {validateCounterDb} from '../src/models/counterDbModel.js';
import {createCounterService} from '../src/services/counterService.js';
import {renderCounters} from '../src/views/counterView.js';
import {setLanguage} from '../src/i18n/i18n.js';

const heroes=[...roster.heroes,...(notes.heroRegistry??[]).map(hero=>({key:hero.key,role:hero.role,name:hero.names.ko}))];
const byKey=key=>db.heroes.find(hero=>hero.heroKey===key);

test('user workbook preserves all 55 directed targets and 159+107 ordered relations',()=>{
 assert.deepEqual(validateCounterDb(db,heroes),{heroes:55,priority:159,conditional:107,relations:266});
 assert.deepEqual(byKey('genji').priority,['zarya','symmetra','cassidy','winston']);
 assert.deepEqual(byKey('genji').conditional,['moira','mei','brigitte']);
 assert.deepEqual(byKey('dva').priority,['zarya','symmetra','brigitte']);
 assert.deepEqual(byKey('junker-queen').priority,['kiriko','ana','mei']);
 assert(byKey('winston').conditional.includes('sombra'));
 assert.match(byKey('winston').sourceNote,/사이버 스페이스/);
 assert.equal(byKey('sombra').role,'support');
 assert.match(byKey('shion').sourceNote,/캐서디/);
 for(const key of ['shion','hudson','tracer','pharah'])assert(byKey(key).priority.length>0);
 assert(db.heroes.every(hero=>hero.sourceReview==='미검수'));
});

test('unknown, duplicate, self, cross-tier duplicate and wrong roles fail without altering the source',()=>{
 const copy=()=>structuredClone(db);
 for(const change of [
  d=>d.heroes[0].priority.push(d.heroes[0].heroKey),
  d=>d.heroes[0].conditional.push(d.heroes[0].priority[0]),
  d=>d.heroes[0].priority[0]='unknown-hero',
  d=>d.heroes[1].heroKey=d.heroes[0].heroKey,
  d=>d.heroes[0].role='support',
 ]){const candidate=copy();change(candidate);assert.throws(()=>validateCounterDb(candidate,heroes));}
 assert.deepEqual(validateCounterDb(db,heroes),{heroes:55,priority:159,conditional:107,relations:266});
});

test('new hero requires an explicit workbook row; inverse relation is only an index',()=>{
 assert.throws(()=>validateCounterDb(db,[...heroes,{key:'future-hero',role:'damage'}]));
 const service=createCounterService();
 const genji=service.getHeroCounters('genji',heroes);
 assert.equal(genji.status,'ready');
 assert.deepEqual(genji.counteredBy.map(row=>row.heroKey),[...byKey('genji').priority,...byKey('genji').conditional]);
 assert.deepEqual(genji.counteredBy.map(row=>row.tier),['priority','priority','priority','priority','conditional','conditional','conditional']);
 const zarya=service.getHeroCounters('zarya',heroes);
 assert(zarya.counters.some(row=>row.targetHeroKey==='genji'));
 assert.equal(zarya.counteredBy.some(row=>row.heroKey==='genji'),byKey('zarya').priority.includes('genji')||byKey('zarya').conditional.includes('genji'));
 assert(genji.counteredBy.every(row=>!('winRate' in row)&&!('score' in row)&&row.status==='candidate'));
});

test('KO EN JA detail shows priority before situational links without internal review text',()=>{
 const dom=new JSDOM('<body></body>'),previous=globalThis.document;globalThis.document=dom.window.document;
 try{for(const [language,priority,conditional] of [['ko','우선 카운터','상황별 카운터'],['en','Priority counters','Situational counters'],['ja','優先カウンター','状況別カウンター']]){
  setLanguage(language);
  const panel=renderCounters(createCounterService().getHeroCounters('genji',heroes));
  assert.equal(panel.querySelectorAll('.counter-group-priority .counter-hero').length,4);
  assert.equal(panel.querySelectorAll('.counter-group-conditional .counter-hero').length,3);
  assert.equal(panel.querySelector('.counter-group-priority h3').textContent,priority);
  assert.equal(panel.querySelector('.counter-group-conditional h3').textContent,conditional);
  assert.equal(panel.querySelector('.counter-hero').getAttribute('href'),'#/heroes/zarya');
  assert(!/미검수|수동 검토|등급별 통계/.test(panel.textContent));
 }}finally{setLanguage('ko');globalThis.document=previous;dom.window.close();}
});
