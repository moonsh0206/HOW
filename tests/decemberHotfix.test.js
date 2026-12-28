import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {latestOfficialRecords} from '../src/models/officialFactModel.js';
import {latestHeroPatch,selectCurrentPatchNote} from '../src/models/officialPatchModel.js';
import {renderPatchNote} from '../src/views/patchNoteView.js';
import {renderHeroPatch} from '../src/views/heroPatchView.js';
import {setLanguage} from '../src/i18n/i18n.js';
import {officialPatchEvents,patchObservationDecision,PATCH_OBSERVATION_V3} from '../src/models/patchObservationV3Model.js';

const archive=JSON.parse(await readFile(new URL('../public/data/patches/notes.json',import.meta.url),'utf8'));

test('December 18 source facts stay current and mode-specific in all languages',()=>{
 const record=latestOfficialRecords(archive).find(row=>row.patchId==='patch-2026-12-18');
 assert(record);assert.equal(record.locales.en.facts.length,28);
  assert.equal(record.locales.ko.facts.length,0);assert.equal(record.locales.ja.facts.length,27);
 const dom=new JSDOM('<body/>'),old=globalThis.document;globalThis.document=dom.window.document;
 try{for(const language of ['ko','en','ja']){
  setLanguage(language);
  const five=latestHeroPatch(archive,'junker-queen','live-5v5',language);
  const six=latestHeroPatch(archive,'junker-queen','live-6v6',language);
   if(language==='ko'){assert.notEqual(five.patch.patchId,'patch-2026-12-18');assert.notEqual(six.patch.patchId,'patch-2026-12-18');}
   else{assert.equal(five.patch.patchId,'patch-2026-12-18');assert.equal(six.patch.patchId,'patch-2026-12-18');
    assert.deepEqual(five.changes.map(change=>[change.abilityName,change.before,change.after]),[[language==='ja'?'カーネイジ':'Carnage',7,9]]);
    assert.deepEqual(six.changes.map(change=>[change.abilityName,change.before,change.after]),[[language==='ja'?'スキャッターガン':'Scattergun',8,7.5],[language==='ja'?'カーネイジ':'Carnage',7,9]]);
    assert(five.patch.sourceLinks[language].includes(`/${language==='ja'?'ja-jp':'en-us'}/`));}
  const hero=renderHeroPatch(archive,'junker-queen');assert.equal(hero.dataset.heroKey,'junker-queen');
  const main=renderPatchNote(selectCurrentPatchNote(archive));assert.equal(main.dataset.patchId,'patch-2026-12-18');
  assert.equal(main.dataset.displayedPatchId,'patch-2026-12-18');
   if(language==='ko'){assert.equal(main.dataset.localization,'awaiting');assert.equal(main.querySelector('[data-localization=official-english]'),null);assert(main.querySelector('.patch-latest-source'));}
   else assert.equal(main.dataset.localization,'available');
 }}finally{globalThis.document=old;setLanguage('ko');dom.window.close();}
});

test('December 18 official facts include other heroes, while unverified effective time cannot create patch observations',()=>{
 const record=latestOfficialRecords(archive).find(row=>row.patchId==='patch-2026-12-18');
 assert(record.facts.some(fact=>fact.heroKey==='tracer'));
 assert(record.facts.some(fact=>fact.heroKey==='mizuki'));
 const event=officialPatchEvents(archive,[]).find(item=>item.id==='patch-2026-12-18');
 assert(event);assert.equal(event.effectiveVerified,false);assert.equal(event.effectiveAt,null);
 assert.deepEqual(PATCH_OBSERVATION_V3.days,[1,7,14]);
 assert.equal(patchObservationDecision({patch:event,now:Date.parse('2026-12-22T00:00:00Z')}).reason,'effective-time-unverified');
});
