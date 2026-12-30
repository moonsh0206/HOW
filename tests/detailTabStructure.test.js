import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {createHeroDetailView} from '../src/views/heroDetailView.js';
import {normalizeHeroDetail} from '../src/models/heroDetailModel.js';
import {createHeroModel} from '../src/models/heroModel.js';
import {setLanguage} from '../src/i18n/i18n.js';

test('detail tabs own content: banner -> tabs -> overview metrics, ordered mobile content, isolated abilities/perks',()=>{
 const dom=new JSDOM('<main id="hero-detail-page"></main>'),previous=globalThis.document;globalThis.document=dom.window.document;
 try{
  const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/overfast-genji.json',import.meta.url))),archive=JSON.parse(fs.readFileSync(new URL('./fixtures/official-source-legacy.json',import.meta.url)));
  const state={status:'ready',result:{detail:normalizeHeroDetail(raw,'genji'),fetchedAt:'2026-11-09T00:00:00Z'}},model=createHeroModel(),view=createHeroDetailView();
  const render=tab=>view.render(state,model,{key:'genji',tab},undefined,undefined,undefined,undefined,undefined,archive);
  render('overview');const root=document.querySelector('#hero-detail-page'),tabs=root.querySelector('.detail-tabs'),overview=root.querySelector('#detail-overview');
  assert(tabs.previousElementSibling.matches('.detail-hero'));assert.equal(tabs.nextElementSibling,overview);
  const grid=overview.querySelector('.detail-overview-grid');assert.deepEqual([...grid.children].map(e=>e.classList.contains('detail-metrics')?'metrics':e.classList.contains('hero-patch-panel')?'patch':e.classList.contains('detail-summary-main')?'main':e.classList.contains('detail-relations')?'relations':e.id),['metrics','patch','main','relations','detail-passives']);
  assert(grid.querySelector('.detail-relations>.counter-panel'));assert(grid.querySelector('.detail-relations>.synergy-panel'));
  assert.equal(grid.querySelectorAll('.detail-metrics>div').length,4);assert(root.querySelector('#detail-abilities').hidden);assert(root.querySelector('#detail-minor').hidden);
  const perkCard=root.querySelector('#detail-minor .ability-card');
  render('abilities');assert(overview.hidden);assert(!root.querySelector('#detail-abilities').hidden);assert(root.querySelector('#detail-abilities #detail-passives'));assert.equal(root.querySelectorAll('#detail-passives').length,1);
  const abilityColumns=[...root.querySelectorAll('#detail-abilities>.ability-grid>.ability-column')];
  assert.equal(abilityColumns.length,2);
  const abilityCards=[...root.querySelectorAll('#detail-abilities>.ability-grid .ability-card')];
  assert.equal(abilityCards.length,state.result.detail.abilities.length);
  assert.equal(abilityColumns[0].firstElementChild.dataset.itemName,state.result.detail.abilities[0].name);
  assert.equal(abilityColumns[1].firstElementChild.dataset.itemName,state.result.detail.abilities[1].name);
  const video=abilityColumns[1].querySelector('.ability-video');
  if(video){video.open=true;assert.equal(abilityColumns[0].querySelector('.ability-video[open]'),null);}
  render('perks');assert(overview.hidden);assert(root.querySelector('#detail-abilities').hidden);assert(!root.querySelector('#detail-minor').hidden);assert.equal(root.querySelector('#detail-minor .ability-card'),perkCard);
  assert.equal(root.querySelectorAll('#detail-minor>h2>small,#detail-major>h2>small').length,0);
  assert.match(root.querySelector('#detail-minor>h2').textContent,/일반 특전 선택률/);
  assert.match(root.querySelector('#detail-major>h2').textContent,/주요 특전 선택률/);
  for(const [language,minor,major] of [['en','Minor perk selection rates','Major perk selection rates'],['ja','一般パーク選択率','メジャーパーク選択率']]){
   setLanguage(language);render('perks');assert(root.querySelector('#detail-minor>h2').textContent.includes(minor));assert(root.querySelector('#detail-major>h2').textContent.includes(major));
  }
  setLanguage('ko');render('perks');
  render('overview');assert(!root.querySelector('#detail-overview').hidden);assert(root.querySelector('.detail-overview-grid>#detail-passives'));assert.equal(root.querySelectorAll('#pick-history').length,1);assert.equal(root.querySelectorAll('#detail-passives').length,1);
 }finally{setLanguage('ko');globalThis.document=previous;dom.window.close();}
});
