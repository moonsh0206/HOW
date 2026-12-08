import {motionTiming,MOTION_EASING} from '../ui/motion.js';
// One persistent question shell; only the question body moves. Cancellation never
// commits a queued answer/route change after the page has been left.
export function createHeroMatchQuestionMotion(root,{window:win=root.ownerDocument.defaultView}={}){
 let generation=0,busy=false,animations=[];
 const clear=()=>{for(const a of animations)a.cancel();animations=[];root.removeAttribute('aria-busy');delete root.dataset.transition;busy=false;};
 return {get busy(){return busy;},cancel(){generation++;clear();},move(commit,direction=1){
  if(busy)return;const body=root.querySelector('.match-question-body');
  if(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches||!body?.animate||!root.isConnected){commit();return;}
  const token=++generation;busy=true;root.dataset.transition='true';root.setAttribute('aria-busy','true');
  const animate=(frames,duration)=>{const a=body.animate(frames,{duration,easing:MOTION_EASING.enter,fill:'both'});animations.push(a);return a.finished;};
  let committed=false;return (async()=>{try{await animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:`translateX(${-direction*8}px)`}],motionTiming(root,'questionOut').duration);if(token!==generation)return;committed=true;commit();if(token!==generation||!root.isConnected)return;await animate([{opacity:0,transform:`translateX(${direction*10}px)`},{opacity:1,transform:'translateX(0)'}],motionTiming(root,'questionIn').duration);}catch{if(token===generation&&root.isConnected&&!committed){committed=true;commit();}}finally{if(token===generation)clear();}})();
 }};
}
