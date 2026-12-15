import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createShopCarousel} from '../src/controllers/shopCarousel.js';
function fixture(){
 const dom=new JSDOM('<section><button></button><div tabindex="0"><a></a><a></a><a></a></div></section>'),win=dom.window,doc=win.document,track=doc.querySelector('div'),toggle=doc.querySelector('button');
 let clock=0,next=0,hidden=false,intersect,mediaChange;const jobs=new Map(),moves=[];
 const media={matches:false,addEventListener(_,fn){mediaChange=fn;},removeEventListener(){mediaChange=null;}};
 win.matchMedia=()=>media;win.setTimeout=(fn,ms)=>{jobs.set(++next,{fn,at:clock+ms});return next;};win.clearTimeout=id=>jobs.delete(id);
 win.IntersectionObserver=class{constructor(fn){intersect=fn;}observe(){}disconnect(){intersect=null;}};
 Object.defineProperty(doc,'hidden',{get:()=>hidden});Object.defineProperty(track,'clientWidth',{value:100});Object.defineProperty(track,'scrollWidth',{value:400});
 [...track.children].forEach((c,i)=>c.getBoundingClientRect=()=>({left:i*120-track.scrollLeft}));
 track.scrollBy=({left})=>{track.scrollLeft=Math.min(300,track.scrollLeft+left);moves.push(track.scrollLeft);};track.scrollTo=({left})=>{track.scrollLeft=left;moves.push(left);};
 const carousel=createShopCarousel({track,toggle,active:true,win});
 const advance=ms=>{const end=clock+ms;while(true){const job=[...jobs.entries()].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!job)break;jobs.delete(job[0]);clock=job[1].at;job[1].fn();}clock=end;};
 return {win,doc,track,toggle,moves,carousel,advance,jobs,media,show(){intersect([{isIntersecting:true,intersectionRatio:1}]);},hide(){hidden=true;doc.dispatchEvent(new win.Event('visibilitychange'));},reduce(){media.matches=true;mediaChange();},destroy(){carousel.destroy();dom.window.close();}};
}
test('shop advances one card every three seconds only in view, and wraps safely after the last card',()=>{
 const h=fixture();try{h.advance(6000);assert.deepEqual(h.moves,[]);h.show();h.advance(2999);assert.deepEqual(h.moves,[]);h.advance(1);assert.deepEqual(h.moves,[120]);h.advance(9000);assert.deepEqual(h.moves,[120,240,300,0]);h.carousel.setActive(false);h.advance(6000);assert.equal(h.moves.length,4);}finally{h.destroy();}
});
test('hover, keyboard focus, explicit pause, hidden documents and reduced motion stop automatic scrolling',()=>{
 const h=fixture();try{h.show();h.track.dispatchEvent(new h.win.Event('pointerenter'));h.advance(6000);assert.equal(h.moves.length,0);h.track.dispatchEvent(new h.win.Event('pointerleave'));h.advance(3000);assert.equal(h.moves.length,1);
 h.track.focus();h.advance(6000);assert.equal(h.moves.length,1);h.track.blur();h.advance(3000);assert.equal(h.moves.length,2);h.toggle.click();h.advance(6000);assert.equal(h.moves.length,2);h.toggle.click();h.advance(3000);assert.equal(h.moves.length,3);
 h.hide();h.advance(6000);assert.equal(h.moves.length,3);h.reduce();assert(h.toggle.disabled);h.advance(6000);assert.equal(h.moves.length,3);
 }finally{h.destroy();assert.equal(h.jobs.size,0);}
});
test('touch interaction gets a reading interval and does not latch hover; destruction clears every callback',()=>{
 const h=fixture();try{h.show();const event=new h.win.Event('pointerenter');Object.defineProperty(event,'pointerType',{value:'touch'});h.track.dispatchEvent(event);h.track.dispatchEvent(new h.win.Event('pointerdown'));h.advance(10000);assert.equal(h.moves.length,0);h.advance(3000);assert.equal(h.moves.length,1);h.carousel.destroy();h.advance(6000);assert.equal(h.moves.length,1);assert.equal(h.jobs.size,0);}finally{h.destroy();}
});
