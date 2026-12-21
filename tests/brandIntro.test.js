import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {LOGO_MARKUP,LOGO_SOURCE_SHA256} from '../src/data/introLogo.js';
import {prepareIntroLogo} from '../scripts/prepare-intro-logo.js';
import {consumeIntroVisit,introGeometry,createBrandIntro,INTRO_SESSION_KEY,INTRO_TIMING} from '../src/controllers/brandIntro.js';

const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
test('synchronous HTML bootstrap covers the first paint and releases on skip or initialization failure',()=>{
 const html=fs.readFileSync('index.html','utf8').replaceAll('%BASE_URL%','/HOW/');
 for(const [path,visited,reduced,expected,navigation='navigate']of [['/HOW/ko/dashboard/',false,false,true],['/HOW/ko/dashboard/',true,false,false],['/HOW/en/dashboard/',false,true,false],['/HOW/ko/tiers/',false,false,false],['/HOW/ko/dashboard/',false,false,false,'back_forward']]){
  const dom=new JSDOM(html,{url:'https://example.test'+path,runScripts:'dangerously',beforeParse(win){win.matchMedia=()=>({matches:reduced});win.performance.getEntriesByType=()=>[{type:navigation}];if(visited)win.sessionStorage.setItem(INTRO_SESSION_KEY,'1');}});
  try{assert.equal(dom.window.document.documentElement.classList.contains('how-brand-intro-prepaint'),expected);if(expected){assert.match(dom.window.document.querySelector('head style').textContent,/body::before/);const intro=createBrandIntro({document:dom.window.document,window:dom.window,base:'/HOW/',storage:dom.window.sessionStorage});assert(!dom.window.document.documentElement.classList.contains('how-brand-intro-prepaint'));assert(dom.window.document.documentElement.classList.contains('how-brand-intro-active'));intro.skip();assert(!dom.window.document.documentElement.classList.contains('how-brand-intro-active'));}}finally{dom.window.close();}
 }
});
test('provided SVG paths/colors/aspect and source hash are preserved; background removed, CSS scoped, static final defaults and one-shot animation',()=>{
 const source=fs.readFileSync('public/assets/branding/HOW_logo_animation.svg','utf8');assert.equal(createHash('sha256').update(source).digest('hex'),LOGO_SOURCE_SHA256);assert.equal(prepareIntroLogo(source).markup,LOGO_MARKUP);
 const a=new JSDOM(source,{contentType:'image/svg+xml'}),b=new JSDOM(LOGO_MARKUP,{contentType:'image/svg+xml'});
 try{assert.equal(b.window.document.documentElement.getAttribute('viewBox'),'0 0 439 217');assert.deepEqual([...a.window.document.querySelectorAll('path')].map(p=>p.getAttribute('d')),[...b.window.document.querySelectorAll('path')].map(p=>p.getAttribute('d')));assert.deepEqual([...a.window.document.querySelectorAll('stop')].map(n=>n.outerHTML),[...b.window.document.querySelectorAll('stop')].map(n=>n.outerHTML));assert.equal(b.window.document.querySelector('svg>rect[width="439"][height="217"]'),null);assert(!LOGO_MARKUP.includes('infinite'));assert(LOGO_MARKUP.includes('#how-brand-svg .tagOp{opacity:1}'));assert.equal((LOGO_MARKUP.match(/4440ms linear 1 both/g)??[]).length,33);for(const [,id]of LOGO_MARKUP.matchAll(/(?:url\(#|href="#)([^)"\s]+)/g))assert(b.window.document.getElementById(id),id);assert.throws(()=>prepareIntroLogo(source.replace('<title>','<script/> <title>')));}finally{a.window.close();b.window.close();}
});
test('only a fresh homepage session plays; reload, deep links, legacy bookmarks, unknown paths, reduced motion and unavailable storage skip',()=>{
 for(const path of ['/HOW/','/HOW/index.html','/HOW/ko/','/HOW/en/dashboard','/HOW/ja/dashboard']){const storage=memory(),location=new URL('https://example.test'+path);assert(consumeIntroVisit({location,base:'/HOW/',storage}));assert.equal(storage.getItem(INTRO_SESSION_KEY),'1');assert.equal(consumeIntroVisit({location,base:'/HOW/',storage}),false);}
 for(const path of ['/HOW/ko/tiers','/HOW/en/heroes/genji','/HOW/ja/player-search#/players/id','/HOW/#heroes','/HOW/#favorites','/HOW/other']){const storage=memory();assert.equal(consumeIntroVisit({location:new URL('https://example.test'+path),base:'/HOW/',storage}),false);assert.equal(consumeIntroVisit({location:new URL('https://example.test/HOW/ko/dashboard'),base:'/HOW/',storage}),false);}
 for(const options of [{reduced:true},{navigationType:'reload'},{navigationType:'back_forward'},{storage:{getItem(){throw Error('denied');}}}])assert.equal(consumeIntroVisit({location:new URL('https://example.test/en/dashboard'),storage:memory(),...options}),false);
});
test('viewport center and target geometry keep 439:217 ratio at desktop and mobile sizes without hardcoded destinations',()=>{
 for(const [width,height]of [[1920,1080],[1440,900],[1366,768],[320,700],[390,844],[430,932]]){const target={left:width-180,top:120,width:120,height:32},g=introGeometry({width,height},target);assert.equal(g.from.left+g.from.width/2,width/2);assert.equal(g.from.top+g.from.height/2,height/2);assert.equal(g.to.left,target.left);assert.equal(g.to.top+g.to.height/2,target.top+16);assert(Math.abs(g.from.width/g.from.height-439/217)<1e-9);assert(Math.abs(g.to.width/g.to.height-439/217)<1e-9);}
});
test('header landing fits visible SVG artwork rather than transparent canvas margins, preserving the source viewBox ratio',()=>{
 const art={x:78.6,y:53,width:295,height:103};for(const width of [96,108]){const target={left:12,top:10,width,height:50},g=introGeometry({width:390,height:844},target,art),scale=g.to.width/439;assert(Math.abs(g.to.left+art.x*scale-target.left)<1e-8);assert(Math.abs(g.to.top+(art.y+art.height/2)*scale-(target.top+25))<1e-8);assert(Math.abs(art.width*scale-width)<1e-8);assert(art.height*scale<=target.height);assert(Math.abs(g.to.width/g.to.height-439/217)<1e-8);}
});
function harness({storage=memory(),path='/HOW/ko/dashboard'}={}){
 const dom=new JSDOM('<html><body><header><a class="header-brand" href="#"><img class="header-logo" alt="HOW"><i>HUB OVERWATCH</i></a></header><nav></nav><main><section id="dashboard-page"><div id="dashboard-filter-host"><button class="filter-combobox-trigger">Region</button></div></section></main><footer></footer></body></html>',{url:'https://example.test'+path,pretendToBeVisual:true});
 const {window:win}=dom,media=new win.EventTarget();media.matches=false;win.matchMedia=()=>media;const frames=new Map(),timers=new Map(),animations=[];let seq=0,clock=0;
 win.Element.prototype.animate=function(keyframes,options){const a={target:this,keyframes,options,cancelled:false,cancel(){this.cancelled=true;}};animations.push(a);return a;};
 const intro=createBrandIntro({document:win.document,window:win,base:'/HOW/',storage,now:()=>clock,requestFrame:fn=>{frames.set(++seq,fn);return seq;},cancelFrame:id=>frames.delete(id),setTimer:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq;},clearTimer:id=>timers.delete(id)}),host=win.document.querySelector('.header-brand');host.getBoundingClientRect=()=>({left:24,top:18,width:108,height:50});intro.mount(host);
 return {dom,win,media,intro,host,frames,timers,animations,step(ms){clock=ms;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn(ms));},close(){intro.destroy();dom.window.close();}};
}
test('one SVG deploys, freezes, flies and lands; dashboard reveal overlaps; watchdog, inert, scroll lock and frames clean up',()=>{
 const h=harness();try{const logo=h.win.document.querySelector('#how-brand-svg');assert(logo.classList.contains('how-brand-deploy'));assert.equal(h.win.document.querySelector('main').inert,true);h.step(0);h.step(2100);assert.equal(h.intro.getState().phase,'hold');assert(!logo.classList.contains('how-brand-deploy'));h.step(2400);assert.equal(h.intro.getState().phase,'flight');assert(h.animations.some(a=>a.target===logo&&a.options.duration===850));h.step(2650);assert(h.animations.some(a=>a.target.id==='dashboard-page'&&a.options.duration===750));h.step(3250);h.step(3400);assert.equal(h.host.querySelector('svg'),logo);assert.equal(logo.hasAttribute('style'),false);assert(h.host.classList.contains('how-brand-settled'));assert.equal(logo.getAttribute('aria-hidden'),'true');assert.equal(h.win.document.querySelectorAll('[data-dashboard-brand-target]').length,0);assert.equal(h.win.document.querySelector('.how-brand-intro'),null);assert.equal(h.win.document.querySelector('main').inert,false);assert.equal(h.win.document.documentElement.style.overflow,'');assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);}finally{h.close();}
});
test('skip/Escape restores the original header, removes the moving SVG, focuses the dashboard and suppresses replay',()=>{
 const storage=memory(),h=harness({storage});try{h.step(0);const tab=new h.win.KeyboardEvent('keydown',{key:'Tab',cancelable:true,bubbles:true});h.win.document.dispatchEvent(tab);assert(tab.defaultPrevented);assert(h.win.document.activeElement.classList.contains('how-brand-skip'));h.win.document.dispatchEvent(new h.win.KeyboardEvent('keydown',{key:'Escape',cancelable:true,bubbles:true}));assert(h.intro.getState().done);assert.equal(h.host.querySelectorAll('svg').length,0);assert(!h.host.classList.contains('how-brand-settled'));assert.equal(h.win.document.activeElement.className,'filter-combobox-trigger');assert.equal(storage.getItem(INTRO_SESSION_KEY),'1');}finally{h.close();}
});
test('hidden tab, reduced motion change, navigation, resize and missing animation callbacks cannot leave the page blocked',()=>{
 for(const reason of ['hidden','reduced','route','watchdog']){const h=harness();try{h.step(0);h.step(2400);if(reason==='hidden'){Object.defineProperty(h.win.document,'hidden',{value:true});h.win.document.dispatchEvent(new h.win.Event('visibilitychange'));}if(reason==='reduced'){h.media.matches=true;h.media.dispatchEvent(new h.win.Event('change'));}if(reason==='route'){h.win.history.pushState(null,'','/HOW/ko/tiers');h.win.dispatchEvent(new h.win.Event('popstate'));}if(reason==='watchdog'){[...h.timers.values()][0].fn();}assert(h.intro.getState().done);assert(!h.win.document.documentElement.classList.contains('how-brand-intro-active'));assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);}finally{h.close();}}
 const h=harness();try{h.step(0);h.step(2400);const logo=h.win.document.querySelector('svg');logo.getBoundingClientRect=()=>({left:200,top:200,width:300,height:300*217/439});h.host.getBoundingClientRect=()=>({left:200,top:250,width:100,height:44});h.step(2800);h.win.dispatchEvent(new h.win.Event('resize'));assert(Math.abs(h.intro.getState().geometry.to.width-44*439/217)<1e-8);assert.equal(h.intro.getState().geometry.to.left,200);h.step(INTRO_TIMING.end);assert.equal(h.host.querySelector('svg'),logo);}finally{h.close();}
});
test('unavailable storage and direct detail startup keep the original header without SVG; duplicate initialization shares one instance',()=>{
 for(const options of [{storage:{getItem(){throw Error();}}},{path:'/HOW/ko/heroes/genji'}]){const h=harness(options);try{assert(h.intro.getState().done);assert.equal(h.host.querySelectorAll('svg').length,0);assert.equal(h.win.document.querySelector('.how-brand-intro'),null);assert(!h.host.classList.contains('how-brand-settled'));assert.equal(createBrandIntro({document:h.win.document,window:h.win}),h.intro);}finally{h.close();}}
});

test('landing respects short header height as well as available width',()=>{const art={x:80,y:50,width:295,height:103},target={left:12,top:5,width:108,height:28},g=introGeometry({width:320,height:700},target,art),scale=g.to.width/439;assert(art.height*scale<=28+1e-8);assert(art.width*scale<=108+1e-8);assert(Math.abs(g.to.top+art.y*scale-target.top)<1e-8);});

test('default header reuses the completed intro artwork before JS and keeps footer unchanged',()=>{
 const html=fs.readFileSync('index.html','utf8'),asset=fs.readFileSync('public/assets/branding/how-header-logo-complete.svg','utf8');
 assert(html.includes('class="header-logo" src="%BASE_URL%assets/branding/how-header-logo-complete.svg"'));
 assert.match(html, /class="footer-brand"[^>]*><img src="%BASE_URL%assets\/branding\/how-header-logo\.svg"/);
 assert.equal(asset,LOGO_MARKUP.replace('viewBox="0 0 439 217"','viewBox="78.6 53.35 297.8 119.53"').replace('width="1756" height="868"','width="297.8" height="119.53"'));
 assert(!asset.includes('class="how-brand-logo how-brand-deploy"'));
});

test('Hero Match external entries play even after a dashboard visit; reload/back/reduced motion do not replay',()=>{
 for(const base of ['/HOW/','/'])for(const lang of ['ko','en','ja'])for(const code of ['', '#/find-your-hero/result/0123012301230123','#/find-your-hero/result/v11-0123012301230123']){
  const storage=memory();storage.setItem(INTRO_SESSION_KEY,'1');const location=new URL('https://example.test'+base+lang+'/find-your-hero'+code);
  assert(consumeIntroVisit({location,base,storage}));
  for(const options of [{reduced:true},{navigationType:'reload'},{navigationType:'back_forward'}])assert.equal(consumeIntroVisit({location,base,storage,...options}),false);
 }
 assert(consumeIntroVisit({location:new URL('https://example.test/HOW/#/find-your-hero/result/v11-0123012301230123'),base:'/HOW/',storage:memory()}));
});
test('shared result logo deploys and reveals Hero Match; navigation/skip safely remove the overlay',()=>{
 for(const cancel of [false,true]){
  const h=harness({path:'/HOW/ko/find-your-hero#/find-your-hero/result/v11-0123012301230123'});
  try{const section=h.win.document.createElement('section');section.id='hero-match-page';section.innerHTML='<button data-match-action="restart">Again</button>';h.win.document.querySelector('main').append(section);h.step(0);h.step(2100);h.step(2400);h.step(2650);assert(h.animations.some(a=>a.target===section&&a.options.duration===750));if(cancel)h.intro.skip();else h.step(3400);assert(h.intro.getState().done);assert.equal(h.win.document.querySelector('.how-brand-intro'),null);assert.equal(h.win.document.querySelector('main').inert,false);assert.equal(h.win.document.activeElement,section.querySelector('button'));assert(h.win.location.hash.includes('v11-0123012301230123'));}
  finally{h.close();}
 }
});
