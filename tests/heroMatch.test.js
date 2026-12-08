import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {HERO_MATCH_PROFILES as profiles} from '../src/data/heroMatchProfiles.js';
import {HERO_MATCH_QUESTIONS as questions,PLAY_DIMENSIONS as play,BEHAVIOR_DIMENSIONS as behavior} from '../src/data/heroMatchQuestions.js';
import {matchHeroes,matchHeroesV10,HERO_MATCH_V10,userTraits,traitDistance,answerCode,decodeAnswers,HERO_MATCH_VERSION} from '../src/domain/heroMatch.js';
import {createHeroMatchModel} from '../src/models/heroMatchModel.js';
import {createHeroMatchService} from '../src/services/heroMatchService.js';
import {heroMatchShareURL} from '../src/services/heroMatchShare.js';
import {heroMatchCatalog} from '../src/i18n/heroMatch.js';
import {setLanguage} from '../src/i18n/i18n.js';
import {parseRoute} from '../src/controllers/routingController.js';
import {routeHash,localizedURL} from '../src/i18n/routes.js';
const roster=JSON.parse(fs.readFileSync('tests/fixtures/overfast-heroes.json','utf8'));
test('complete current 54-hero roster: unique identities, roles, reviewed evidence, localized profiles and bounded vectors',()=>{
 assert.equal(profiles.length,54);assert.deepEqual(profiles.map(p=>p.key).sort(),roster.map(p=>p.key).sort());assert.equal(new Set(profiles.map(p=>JSON.stringify(p.traits))).size,54);
 for(const p of profiles){assert.equal(p.role,roster.find(h=>h.key===p.key).role);assert.equal(p.reviewedAt,'2026-12-04');assert(p.sources.every(s=>s.startsWith('https://overwatch.blizzard.com/')));assert(p.evidenceAbilities.length>0);assert.deepEqual(Object.keys(p.traits),[...play,...behavior]);assert(Object.values(p.traits).every(n=>Number.isFinite(n)&&n>=0&&n<=100));assert.equal(p.tags.length,3);assert(p.tags.every(k=>Object.hasOwn(p.traits,k)));for(const lang of ['ko','en','ja'])for(const field of ['name','title','basis','description'])assert(p[field][lang]?.trim());}
 for(const values of Object.values(heroMatchCatalog))assert.deepEqual(Object.keys(values),['ko','en','ja']);
});
test('16 questions, four meaningful options each; every answer affects a dimension in its own group',()=>{
 assert.equal(questions.length,16);assert.equal(questions.filter(q=>q.group==='play').length,10);assert.equal(questions.filter(q=>q.group==='behavior').length,6);
 for(const q of questions){assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(o=>JSON.stringify(o.traits))).size,4);for(const o of q.options){assert(Object.keys(o.traits).every(k=>(q.group==='play'?play:behavior).includes(k)));for(const lang of ['ko','en','ja'])assert(o.label[lang]&&q.prompt[lang]);}}
 const base=Array(16).fill(0),traits=userTraits(base);for(let i=0;i<16;i++){const a=[...base];a[i]=3;assert.notDeepEqual(userTraits(a),traits);}
});
test('normalized distance gives exactly 60% play and 40% behavior, no tier/score inputs or hero-specific bonuses',()=>{
 const zero=Object.fromEntries([...play,...behavior].map(k=>[k,0])),p={...zero,...Object.fromEntries(play.map(k=>[k,100]))},b={...zero,...Object.fromEntries(behavior.map(k=>[k,100]))};assert(Math.abs(traitDistance(zero,p)-.6)<1e-12);assert(Math.abs(traitDistance(zero,b)-.4)<1e-12);
 const a=Array(16).fill(2),result=matchHeroes(a);assert.deepEqual(result,matchHeroes(a));for(const role of ['tank','damage','support'])assert.equal(result.roles[role].hero.role,role);const twins=[{...profiles[0],key:'b',traits:result.traits},{...profiles[0],key:'a',traits:result.traits}];assert.equal(matchHeroes(a,twins).ranked[0].hero.key,'a');assert.equal(matchHeroes(a,twins).top[0].score,100);
 assert.deepEqual(matchHeroes(a,profiles.map(p=>({...p,metaScore:0,tier:'D'}))).ranked.map(r=>[r.hero.key,r.score]),result.ranked.map(r=>[r.hero.key,r.score]));
});
test('all 54 heroes have a real 16-answer winning witness; distribution counts and sensitivities remain explicit',()=>{
 const report=JSON.parse(fs.readFileSync('docs/qa/hero-match/distribution.json','utf8'));assert.equal(report.reachable,54);assert.deepEqual(report.unreachable,[]);assert.equal(Object.values(report.counts).reduce((a,b)=>a+b),report.samples);
 for(const hero of profiles)assert.equal(matchHeroesV10(report.witnesses[hero.key]).top[0].hero.key,hero.key);assert(report.sensitivity.every(row=>row.changed>0&&row.changed<=row.samples));
});
test('invalid/incomplete answers fail closed; localized result links keep responses in fragments only',()=>{
 for(const a of [[],Array(16).fill(null),Array(16).fill(4),Array(16).fill(-1)])assert.throws(()=>matchHeroes(a));assert.throws(()=>decodeAnswers('x'.repeat(16)));
 const a=Array(16).fill(3);assert.deepEqual(decodeAnswers(answerCode(a)),a);try{for(const lang of ['ko','en','ja']){setLanguage(lang);for(const base of ['/','/HOW/']){const url=new URL(heroMatchShareURL(a,{base,origin:'https://example.test',version:HERO_MATCH_V10}));assert.equal(url.pathname,base+lang+'/find-your-hero');assert.equal(url.search,'');const hash=routeHash(url,base);assert.deepEqual(parseRoute(hash),{page:'find-hero',code:answerCode(a)});assert.equal(localizedURL(hash,lang,base),url.pathname+url.hash);}}}finally{setLanguage('ko');}
});
test('quiz back/edit/resume/retest and shared result do not need network or persistent personal storage',()=>{
 const data=new Map(),storage=()=>({setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}),model=createHeroMatchModel({storage});model.start();model.answer(1);model.next();model.previous();model.answer(3);assert.equal(model.state.answers[0],3);const resumed=createHeroMatchModel({storage});assert.deepEqual(resumed.state.answers,model.state.answers);resumed.start();for(let i=0;i<16;i++){resumed.state.index=i;resumed.answer(i%4);resumed.next();}assert.equal(resumed.state.stage,'analyzing');resumed.finish();assert.equal(resumed.state.stage,'result');assert.match(resumed.state.resultId,/^[a-f0-9-]{36}$/);const id=resumed.state.resultId;resumed.reset();assert(resumed.state.answers.every(a=>a===null));assert.equal(resumed.state.resultId,null);resumed.shared('0123012301230123');assert.equal(resumed.state.shared,true);assert.equal(resumed.state.resultId,null);assert.notEqual(resumed.state.resultId,id);
 const blocked=createHeroMatchModel({storage:()=>{throw Error();}});blocked.start();blocked.answer(0);assert.equal(blocked.state.answers[0],0);assert.equal(blocked.state.available,false);
});
test('stats requests share one promise/cache, fail independently from quiz and never fetch when unconfigured',async()=>{
 let calls=0,release,clock=0;const payload={quiz_version:HERO_MATCH_VERSION,status:'ready',total:20,heroes:[],types:[],countries:[],asOf:'2026-12-04T01:00:00Z'};const s=createHeroMatchService({base:'https://stats.test',now:()=>clock,fetcher:()=>{calls++;return new Promise(r=>release=()=>r(Response.json(payload)));}});const a=s.stats('KR'),b=s.stats('KR');release();assert.deepEqual(await a,await b);assert.equal(calls,1);await s.stats('KR');assert.equal(calls,1);clock=60001;const c=s.stats('KR');release();await c;assert.equal(calls,2);assert.deepEqual(await createHeroMatchService({base:'',fetcher:()=>{throw Error();}}).stats(),{status:'unconfigured'});assert.equal(matchHeroes(Array(16).fill(0)).version,HERO_MATCH_VERSION);
});
