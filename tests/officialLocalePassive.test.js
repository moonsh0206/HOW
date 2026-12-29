import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {setLanguage} from '../src/i18n/i18n.js';
import {sourceFactItem,officialFactUnit} from '../src/views/officialSourceView.js';
import {normalizeHeroDetail} from '../src/models/heroDetailModel.js';
import {validateOfficialPassiveClassification} from '../src/models/officialPassiveModel.js';
import {parseOfficialHero} from '../scripts/lib/officialHeroRoster.js';
import {createHeroDetailService} from '../src/services/heroDetailService.js';

const archive=JSON.parse(await readFile(new URL('../public/data/patches/notes.json',import.meta.url),'utf8'));

test('official Korean ammunition uses 발 and never displays an English source fact as Korean text',()=>{
 const record=archive.officialRecords.find(r=>r.patchId==='patch-2026-11-03'&&r.sources[0].locale==='ko-kr');
 const native=record.facts.find(f=>f.heroKey==='ramattra'&&f.before===100&&f.after===125);
 assert(native);assert.equal(native.unit,'rounds');assert.match(native.evidenceText,/100발에서 125발/);
 const dom=new JSDOM('<body></body>'),old=globalThis.document;globalThis.document=dom.window.document;
 try{
  setLanguage('ko');const row=sourceFactItem(native);
  assert.match(row.querySelector('.patch-values').textContent,/100발 → 125발/);
  assert.equal(row.querySelector('.patch-summary').lang,'ko');
  assert(row.querySelector('a').href.includes('/ko-kr/'));
  const english={...native,contentLanguage:'en',sourceLocale:'en-us',sourceUrl:native.sourceUrl.replace('/ko-kr/','/en-us/'),evidenceText:'Ammo increased from 100 rounds to 125 rounds.'};
  const missing=sourceFactItem(english);
  assert.equal(missing.dataset.localization,'awaiting');assert.equal(missing.querySelector('.patch-values'),null);
  assert(!missing.textContent.includes('Ammo increased'));
  assert.equal(officialFactUnit('rounds','en'),' rounds');
  assert.equal(officialFactUnit('rounds','ja'),'発');
 }finally{setLanguage('ko');globalThis.document=old;dom.window.close();}
});

test('Hudson official KO/EN/JA ability becomes the unique passive, with unknown new heroes flagged for review',()=>{
 const hudson=archive.heroRegistry.find(hero=>hero.key==='hudson');assert(hudson);
 validateOfficialPassiveClassification([hudson]);
 for(const [lang,name] of Object.entries({ko:'잠복 수사',en:'Stakeout',ja:'ステークアウト'})){
  const detail=normalizeHeroDetail(hudson.details[lang],'hudson');
  assert.equal(detail.passiveClassification,'verified');
  assert.deepEqual(detail.uniquePassives.map(ability=>ability.name),[name]);
  assert.equal(detail.abilities.length,5);
  assert(hudson.details[lang].sourceUrl.includes(`/${{ko:'ko-kr',en:'en-us',ja:'ja-jp'}[lang]}/`));
 }
 const html='<title>Example Hero</title><h1>Example Hero</h1><h2>Abilities</h2><h3>Example Ability</h3><p>An ability from the official source.</p>';
 const unknown=parseOfficialHero(html,'example','damage','en-us','Example Hero');
 assert.equal(unknown.passiveClassification,'review-required');
 assert.equal(unknown.abilities.filter(ability=>ability.kind==='passive').length,0);
 assert.throws(()=>validateOfficialPassiveClassification([{key:'hudson',details:{ko:{passiveClassification:'verified',abilities:[]}}}]));
});
test('a successful third-party Hudson detail still receives the verified official passive once',async()=>{
 const hudson=archive.heroRegistry.find(hero=>hero.key==='hudson');
 const service=createHeroDetailService({locale:()=> 'ko-kr',officialHeroes:()=>[hudson],fetcher:async()=>Response.json({...hudson.details.ko,abilities:hudson.details.ko.abilities.map(({kind,...ability})=>ability)})});
 const {detail}=await service.getHero('hudson');
 assert.equal(detail.uniquePassives.length,1);
 assert.equal(detail.uniquePassives[0].name,'잠복 수사');
 assert.equal(detail.abilities.length,5);
 assert.equal(detail.officialSource,hudson.details.ko.sourceUrl);
});
