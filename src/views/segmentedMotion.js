import {motionTiming} from '../ui/motion.js';
// Decorative overlay only: the existing controls remain the sole source of selection/route state.
export function installSegmentedMotion(doc=document){const win=doc.defaultView,active=new Map();let frame=null,disposed=false;
 const clear=()=>{if(frame!==null)win.cancelAnimationFrame(frame);frame=null;for(const {animation,indicator}of active.values()){animation.cancel();indicator.remove();}active.clear();};
 const click=event=>{const control=event.target.closest?.('button,a'),host=control?.closest('.role-filters,.detail-tabs,.match-global-tabs');if(!host||event.defaultPrevented||control.disabled||win.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const old=host.querySelector('[aria-pressed=true],[aria-current=page]');if(!old||old===control)return;const previous=old.getBoundingClientRect();if(frame!==null)win.cancelAnimationFrame(frame);
 frame=win.requestAnimationFrame(()=>{frame=null;if(disposed||!host.isConnected||host.closest('[hidden]'))return;const selected=host.querySelector('[aria-pressed=true],[aria-current=page]');if(!selected||selected===old||!selected.animate)return;const bounds=host.getBoundingClientRect(),next=selected.getBoundingClientRect();if(!next.width||!previous.width)return;
 const prior=active.get(host);prior?.animation.cancel();prior?.indicator.remove();const indicator=doc.createElement('span');indicator.className='ui-selection-indicator';indicator.setAttribute('aria-hidden','true');Object.assign(indicator.style,{left:next.left-bounds.left+'px',top:next.top-bounds.top+'px',width:next.width+'px',height:next.height+'px'});host.classList.add('ui-segmented');host.append(indicator);
 try{const animation=indicator.animate([{transform:`translateX(${previous.left-next.left}px) scaleX(${previous.width/next.width})`,opacity:.35},{transform:'translateX(0) scaleX(1)',opacity:1}],motionTiming(host,'tab'));const state={indicator,animation};active.set(host,state);animation.finished.catch(()=>{}).finally(()=>{indicator.remove();if(active.get(host)===state)active.delete(host);});}catch{indicator.remove();}
 });};
 const hidden=()=>{if(doc.hidden)clear();};doc.addEventListener('visibilitychange',hidden);win.addEventListener('hashchange',clear);
 doc.addEventListener('click',click,true);win.addEventListener('pagehide',clear);const media=win.matchMedia?.('(prefers-reduced-motion: reduce)'),change=()=>{if(media.matches)clear();};media?.addEventListener?.('change',change);
 return {destroy(){disposed=true;clear();doc.removeEventListener('click',click,true);doc.removeEventListener('visibilitychange',hidden);win.removeEventListener('hashchange',clear);win.removeEventListener('pagehide',clear);media?.removeEventListener?.('change',change);}};
}
