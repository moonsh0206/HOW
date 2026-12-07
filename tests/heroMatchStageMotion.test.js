import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createHeroMatchStageMotion} from '../src/views/heroMatchStageMotion.js';
function harness(){
 const dom=new JSDOM('<div id="stage"></div>',{pretendToBeVisual:true}),win=dom.window,root=win.document.querySelector('#stage'),frames=new Map();let sequence=0,observer;
 const reduced=new win.EventTarget(),fine=new win.EventTarget();reduced.matches=false;fine.matches=true;win.matchMedia=q=>q.includes('reduce')?reduced:fine;
 win.requestAnimationFrame=fn=>{frames.set(++sequence,fn);return sequence;};win.cancelAnimationFrame=id=>frames.delete(id);
 win.IntersectionObserver=class{constructor(callback){observer=this;this.callback=callback;this.disconnected=false;}observe(){}disconnect(){this.disconnected=true;}};
 root.getBoundingClientRect=()=>({left:0,top:0,width:1000,height:600});
 const motion=createHeroMatchStageMotion(root),emit=(x,y,type='mouse')=>{const event=new win.Event('pointermove');Object.defineProperties(event,{clientX:{value:x},clientY:{value:y},pointerType:{value:type}});root.dispatchEvent(event);};
 return {dom,win,root,frames,motion,reduced,fine,get observer(){return observer;},emit,flush(){const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn());},close(){motion.destroy();dom.window.close();}};
}
test('stage pointer coalesces to one frame, clamps movement, and never animates the document or CTA',()=>{
 const h=harness();try{h.emit(600,200);h.emit(5000,-500);assert.equal(h.frames.size,1);h.flush();assert.equal(h.root.style.getPropertyValue('--stage-x'),'8.00px');assert.equal(h.root.style.getPropertyValue('--stage-y'),'-5.00px');assert.equal(h.frames.size,0);assert.equal(h.win.document.documentElement.getAttribute('style'),null);h.root.dispatchEvent(new h.win.Event('pointerleave'));assert.equal(h.root.style.getPropertyValue('--stage-x'),'');}finally{h.close();}
});
test('touch, narrow screens and reduced motion never schedule pointer frames; hidden/offscreen state pauses idle motion',()=>{
 const h=harness();try{h.emit(800,100,'touch');assert.equal(h.frames.size,0);h.fine.matches=false;h.fine.dispatchEvent(new h.win.Event('change'));h.emit(800,100);assert.equal(h.frames.size,0);h.fine.matches=true;h.reduced.matches=true;h.reduced.dispatchEvent(new h.win.Event('change'));assert.equal(h.root.dataset.stageMotion,'paused');h.emit(800,100);assert.equal(h.frames.size,0);h.reduced.matches=false;h.reduced.dispatchEvent(new h.win.Event('change'));assert.equal(h.root.dataset.stageMotion,'running');h.observer.callback([{isIntersecting:false}]);assert.equal(h.root.dataset.stageMotion,'paused');h.observer.callback([{isIntersecting:true}]);Object.defineProperty(h.win.document,'hidden',{value:true,configurable:true});h.win.document.dispatchEvent(new h.win.Event('visibilitychange'));assert.equal(h.root.dataset.stageMotion,'paused');}finally{h.close();}
});
test('destroy cancels a pending frame, disconnects observation and removes event responses',()=>{
 const h=harness();try{h.emit(800,100);assert.equal(h.frames.size,1);h.motion.destroy();assert.equal(h.frames.size,0);assert(h.observer.disconnected);h.emit(900,200);assert.equal(h.frames.size,0);h.reduced.dispatchEvent(new h.win.Event('change'));assert.equal(h.root.dataset.stageMotion,'paused');h.motion.destroy();}finally{h.close();}
});
