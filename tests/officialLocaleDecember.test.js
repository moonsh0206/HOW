import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {extractOfficialFacts} from '../scripts/lib/officialFactParser.js';
import {latestOfficialRecords,projectOfficialLocale} from '../src/models/officialFactModel.js';

test('Japanese technical test does not duplicate the live patch ID; Queen facts keep their mode and source language',()=>{
 const notes=JSON.parse(fs.readFileSync('public/data/patches/notes.json'));
 const heroes=[...JSON.parse(fs.readFileSync('src/data/patchHeroNames.json')),...notes.officialHeroNames.map(h=>({key:h.key,name:h.names.ko,nameEn:h.names.en,nameJa:h.names.ja}))];
 const html=`<div class="PatchNotes-patch PatchNotes-live"><span class="anchor" id="patch-2026-12-18"></span><h2 class="PatchNotes-patchTitle">テクニカル・テスト実施のお知らせ</h2></div>
 <div class="PatchNotes-patch PatchNotes-live"><span class="anchor" id="patch-2026-12-18"></span><h2 class="PatchNotes-patchTitle">[オーバーウォッチ] 2026年12月19日配信パッチ内容のおしらせ</h2>
 <section class="PatchNotes-section"><h3 class="PatchNotes-sectionTitle">5v5</h3><div class="PatchNotesHeroUpdate"><h4 class="PatchNotesHeroUpdate-name">ジャンカー・クイーン</h4><div class="PatchNotesAbilityUpdate"><h5 class="PatchNotesAbilityUpdate-name">カーネイジ</h5><ul><li>クールダウンが7秒から9秒に延長</li></ul></div></div></section>
 <section class="PatchNotes-section"><h3 class="PatchNotes-sectionTitle">6v6</h3><div class="PatchNotesHeroUpdate"><h4 class="PatchNotesHeroUpdate-name">ジャンカー・クイーン</h4><div class="PatchNotesAbilityUpdate"><h5 class="PatchNotesAbilityUpdate-name">スキャッターガン</h5><ul><li>ペレット1発あたりのダメージが8から7.5に減少</li></ul></div></div></section></div>`;
 const sourceUrl='https://overwatch.blizzard.com/ja-jp/news/patch-notes/live/2026/12/';
 const pages=extractOfficialFacts(html,{locale:'ja-jp',sourceUrl,heroes});
 assert.equal(pages.length,1);assert.deepEqual(pages[0].facts.map(f=>[f.heroKey,f.gameMode,f.abilityName,f.contentLanguage]),[
  ['junker-queen','live-5v5','カーネイジ','ja'],['junker-queen','live-6v6','スキャッターガン','ja']]);
 const latest=latestOfficialRecords(notes).find(r=>r.patchId==='patch-2026-12-18');
 const ja=projectOfficialLocale(latest,'ja');assert(ja.facts.some(f=>f.heroKey==='junker-queen'&&f.abilityName==='カーネイジ'));
 const ko=projectOfficialLocale(latest,'ko');assert.equal(ko.facts.length,0);
});
