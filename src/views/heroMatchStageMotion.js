// Pointer movement schedules one frame only; idle motion is CSS transform/opacity.
// This module owns no quiz state, timers, data or routing.
export function createHeroMatchStageMotion(root,{window:win=root.ownerDocument.defaultView,document:doc=root.ownerDocument}={}){
 const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)'),fine=win.matchMedia?.('(min-width: 768px) and (pointer: fine)');
 let disposed=false,frame=null,point=null,intersecting=true;
 const reset=()=>{point=null;if(frame!==null){win.cancelAnimationFrame(frame);frame=null;}root.style.removeProperty('--stage-x');root.style.removeProperty('--stage-y');};
 const sync=()=>{const running=!disposed&&!doc.hidden&&intersecting&&!reduced?.matches;root.dataset.stageMotion=running?'running':'paused';if(!running||!fine?.matches)reset();};
 const move=event=>{
  if(disposed||root.dataset.stageMotion!=='running'||!fine?.matches||event.pointerType&&event.pointerType!=='mouse')return;
  point={x:event.clientX,y:event.clientY};if(frame!==null)return;
  frame=win.requestAnimationFrame(()=>{frame=null;if(!point||disposed)return;const bounds=root.getBoundingClientRect();if(!bounds.width||!bounds.height)return;
   const x=Math.max(-1,Math.min(1,(point.x-bounds.left)/bounds.width*2-1)),y=Math.max(-1,Math.min(1,(point.y-bounds.top)/bounds.height*2-1));
   root.style.setProperty('--stage-x',(x*8).toFixed(2)+'px');root.style.setProperty('--stage-y',(y*5).toFixed(2)+'px');
  });
 };
 const observer=win.IntersectionObserver?new win.IntersectionObserver(entries=>{intersecting=entries[0]?.isIntersecting??true;sync();},{threshold:.02}):null;
 root.addEventListener('pointermove',move,{passive:true});root.addEventListener('pointerleave',reset);doc.addEventListener('visibilitychange',sync);reduced?.addEventListener?.('change',sync);fine?.addEventListener?.('change',sync);observer?.observe(root);sync();
 return {destroy(){if(disposed)return;disposed=true;reset();observer?.disconnect();root.dataset.stageMotion='paused';root.removeEventListener('pointermove',move);root.removeEventListener('pointerleave',reset);doc.removeEventListener('visibilitychange',sync);reduced?.removeEventListener?.('change',sync);fine?.removeEventListener?.('change',sync);}};
}
