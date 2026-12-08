import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFile} from 'node:fs/promises';
import {heroMatchSocialMetadata,applyHeroMatchSocialMetadata,HERO_MATCH_SOCIAL} from '../scripts/hero-match-social.js';
for(const language of ['ko','en','ja'])test(`static social metadata: ${language}`,async()=>{
 for(const base of ['/HOW/','/','/how-web/']){
  const doc=new JSDOM('<!doctype html><head><meta name="description" content="old"></head>').window.document;
  const options={language,base};const result=applyHeroMatchSocialMetadata(doc,options);applyHeroMatchSocialMetadata(doc,options);
  assert.equal(doc.title,HERO_MATCH_SOCIAL[language].title);
  for(const [key,value] of Object.entries(result.properties))assert.equal(doc.querySelector(`meta[property="${key}"]`).content,value);
  assert.equal(doc.querySelectorAll('meta[property="og:image"]').length,1);
  assert.equal(result.properties['og:url'],`https://moonsh0206.github.io${base}${language}/find-your-hero`);
  assert(!result.properties['og:url'].includes('#'));
  assert.equal(result.names['twitter:image'],result.properties['og:image']);
 }
 const png=await readFile(`public/assets/hero-match/social/cover-${language}.png`);
 assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
});
test('social metadata rejects nonpublic origins and invalid language/base',()=>{
 for(const options of [{language:'xx'},{language:'ko',origin:'http://example.com'},{language:'ko',origin:'https://user:password@example.com'},{language:'ko',base:'../'}])assert.throws(()=>heroMatchSocialMetadata(options));
});
