/** Persistent question-shell effects; body updates never recreate the frame. */
export function createHeroMatchFrameMotion(root,{window:win=root.ownerDocument.defaultView}={}){
 let disposed=false,timer=null,frame=null;const doc=root.ownerDocument,reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 const refresh=()=>{root.classList.toggle('match-frame-paused',doc.hidden||reduced?.matches||!visible);};let visible=true;
 const observer=win.IntersectionObserver?new win.IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;refresh();}):null;observer?.observe(root);
 doc.addEventListener('visibilitychange',refresh);reduced?.addEventListener?.('change',refresh);root.classList.add('match-frame-enter');refresh();
 return {pulse(){if(disposed||reduced?.matches)return;win.clearTimeout(timer);if(frame!==null)win.cancelAnimationFrame(frame);root.classList.remove('match-frame-selected');frame=win.requestAnimationFrame(()=>{frame=null;if(disposed)return;root.classList.add('match-frame-selected');timer=win.setTimeout(()=>root.classList.remove('match-frame-selected'),650);});},destroy(){disposed=true;win.clearTimeout(timer);if(frame!==null)win.cancelAnimationFrame(frame);observer?.disconnect();doc.removeEventListener('visibilitychange',refresh);reduced?.removeEventListener?.('change',refresh);root.classList.add('match-frame-paused');root.classList.remove('match-frame-selected');}};
}
