import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import database from '../src/data/synergyDbV1.json' with {type:'json'};
import counter from '../src/data/counterDbV02.json' with {type:'json'};
import {SYNERGIES,SYNERGY_REVIEW} from '../src/data/synergies.js';
import {normalizeSynergies} from '../src/models/synergyModel.js';
import {createSynergyService} from '../src/services/synergyService.js';
import {renderSynergies} from '../src/views/synergyView.js';
import {setLanguage} from '../src/i18n/i18n.js';

const roles=new Map(counter.heroes.map(row=>[row.heroKey,row.role]));
const heroes=counter.heroes.map(row=>({key:row.heroKey,name:row.heroKey,portrait:''}));

test('all 55 directed source rows are preserved without reverse inference or a three-ally cap',()=>{
 assert.equal(roles.size,55);assert.equal(roles.get('sombra'),'support');
 assert.deepEqual(database.counts,{heroes:55,teamSynergy:125,sameRolePair:80});
 assert.equal(SYNERGIES.length,205);assert.equal(SYNERGY_REVIEW.length,55);
 assert.deepEqual(normalizeSynergies(SYNERGIES),SYNERGIES);
 const service=createSynergyService();
 for(const hero of counter.heroes){
  const result=service.getHeroSynergies(hero.heroKey,heroes);
  const team=SYNERGIES.filter(row=>row.subjectHeroId===hero.heroKey&&row.relationType==='team_synergy').map(row=>row.partnerHeroId);
  const pairs=SYNERGIES.filter(row=>row.subjectHeroId===hero.heroKey&&row.relationType==='same_role_pair').map(row=>row.partnerHeroId);
  assert.deepEqual(result.allies.map(row=>row.allyHeroKey),team,hero.heroKey);
  assert.deepEqual(result.supportPairs.map(row=>row.allyHeroKey),hero.role==='support'?pairs:[],hero.heroKey);
 }
 assert(SYNERGIES.some(row=>row.subjectHeroId==='hudson'));
 assert(SYNERGIES.every(row=>!('winRate' in row)&&!('score' in row)));
});

test('invalid IDs, duplicates, self links, wrong-role pairs and evidence URLs fail closed',()=>{
 const row=SYNERGIES[0];
 for(const bad of [
  {...row,partnerHeroId:'missing'},
  {...row,partnerHeroId:row.subjectHeroId},
  {...row,subjectHeroId:'future-hero'},
  {...row,evidenceUrl:'javascript:alert(1)'},
  {...row,relationType:'same_role_pair'},
 ])assert.throws(()=>normalizeSynergies([bad]));
 assert.throws(()=>normalizeSynergies([row,row]));
 assert.equal(createSynergyService([{}]).getHeroSynergies('genji',heroes).status,'error');
});

test('support and situational damage pairs retain the workbook order in KO/EN/JA',()=>{
 const dom=new JSDOM('<body></body>'),prior=globalThis.document;globalThis.document=dom.window.document;
 try{
  const service=createSynergyService();
  for(const [language,heading,damageHeading] of [['ko','지원 페어','상황별 공격 페어 후보'],['en','Support pairs','Situational damage pair candidates'],['ja','サポート・ペア','状況別ダメージ・ペア候補']]){
   setLanguage(language);
   const support=renderSynergies(service.getHeroSynergies('ana',heroes));
   assert(support.textContent.includes(heading));
   assert.equal(support.querySelectorAll('.counter-hero').length,4);
   assert.equal(support.querySelectorAll('details').length,0);
   const damage=renderSynergies(service.getHeroSynergies('genji',heroes));
   assert(damage.textContent.includes(damageHeading));
   assert.deepEqual([...damage.querySelectorAll('.counter-hero')].map(link=>link.getAttribute('href')),['#/heroes/winston','#/heroes/ana','#/heroes/tracer','#/heroes/echo']);
   assert.equal(damage.querySelectorAll('.counter-hero').length,4);
   assert.equal(renderSynergies(service.getHeroSynergies('winston',heroes)).querySelectorAll('.synergy-pair-title').length,1,'tank keeps only its team section');
   assert.equal(renderSynergies(service.getHeroSynergies('unknown',heroes)).querySelectorAll('.synergy-pair-title').length,0,'an undefined pair is not filled');
  }
  setLanguage('ko');
 }finally{globalThis.document=prior;}
});
