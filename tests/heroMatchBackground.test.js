import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {renderHeroMatchStart} from '../src/views/heroMatchStartView.js';
import {setLanguage} from '../src/i18n/i18n.js';
test('one untouched official background is preserved, with lightweight responsive WebP derivatives',()=>{
 const original=fs.readFileSync('public/assets/hero-match/ow2-action-original.png');assert.equal(createHash('sha256').update(original).digest('hex'),'a02f8c0ce7f8749d45a8cb2767ba6b658fb8412cda9745fa774cfe057b9e781d');assert.equal(original.readUInt32BE(16),1920);assert.equal(original.readUInt32BE(20),1080);
 for(const width of [960,1920]){const data=fs.readFileSync(`public/assets/hero-match/ow2-action-${width}.webp`);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert(data.length<original.length/8);}
});
test('KO/EN/JA use a single decorative image, separate input-safe layers, priority loading, summary and fan notice',()=>{
 const dom=new JSDOM('<main></main>'),previous=globalThis.document;globalThis.document=dom.window.document;
 try{for(const language of ['ko','en','ja']){setLanguage(language);const panel=renderHeroMatchStart({answers:Array(16).fill(null)}),image=panel.querySelector('img');assert.equal(panel.querySelectorAll('img').length,1);assert.equal(panel.querySelectorAll('.match-lineup,[data-stage-hero]').length,0);assert.equal(image.alt,'');assert.equal(image.loading,'eager');assert.equal(image.getAttribute('fetchpriority'),'high');assert.equal(image.closest('[aria-hidden=true]').className,'match-cinematic-background');assert(panel.querySelector('source').srcset.includes('960w'));assert(panel.querySelector('source').srcset.includes('1920w'));for(const selector of ['.match-cinematic-background','.match-cinematic-overlay','.match-cinematic-glow','.match-cinematic-particles'])assert.equal(panel.querySelector(selector).getAttribute('aria-hidden'),'true');assert.equal(panel.querySelectorAll('.match-cinematic-particles i').length,6);assert(panel.querySelector('.match-cinematic-summary').textContent);assert(panel.querySelector('.match-fan-notice').textContent.includes('Blizzard Entertainment'));assert.equal(panel.querySelector('[data-match-action=start]').disabled,false);assert.equal(panel.querySelector('h1').id,'match-start-title');}}finally{globalThis.document=previous;setLanguage('ko');dom.window.close();}
});

test('CTA entrance is separate from button interaction and facts, with a decorative arrow and resumable action',()=>{
 const dom=new JSDOM('<main></main>'),previous=globalThis.document;globalThis.document=dom.window.document;
 try{for(const resumed of [false,true]){const answers=Array(16).fill(null);if(resumed)answers[0]=1;const panel=renderHeroMatchStart({answers}),button=panel.querySelector('[data-match-action=start]');assert.equal(button.parentElement.className,'match-start-cta');assert.equal(button.querySelector('.match-start-arrow').getAttribute('aria-hidden'),'true');assert.equal(panel.querySelector('.match-facts').parentElement,button.parentElement.parentElement);assert(!button.contains(panel.querySelector('.match-facts')));assert.equal(button.type,'button');assert.equal(button.disabled,false);}}finally{globalThis.document=previous;dom.window.close();}
});
