import {motionTiming} from '../ui/motion.js';
const running=new Map();

// Capture the visible geometry before applying the existing component's state change.
export function animateMeasuredLayout(element,change,{children=()=>[...element.children],finish=()=>{}}={}){
 const timing={...motionTiming(element,'disclosure'),fill:'both'};
 const win=element.ownerDocument.defaultView,start=element.getBoundingClientRect().height;
 running.get(element)?.cancel(false);
 change();const end=element.getBoundingClientRect().height;
 const reduced=win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let done=false,animations=[],observer;
 const settle=(commit=true)=>{if(done)return;done=true;observer?.disconnect();for(const a of animations)a.cancel();if(running.get(element)===handle)running.delete(element);element.style.overflow=originalOverflow;if(commit)finish();};
 const handle={cancel:settle},originalOverflow=element.style.overflow;
 if(reduced||!element.animate||Math.abs(start-end)<.5){finish();return {cancel(){}};}
 running.set(element,handle);element.style.overflow='clip';
 const height=element.animate([{height:start+'px'},{height:end+'px'}],timing);animations.push(height);
 const opening=end>start;
 for(const child of children().filter(el=>!el.hidden))if(child.animate)animations.push(child.animate(opening?[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}]:[{opacity:1},{opacity:0,transform:'translateY(-4px)'}],{...timing,duration:opening?260:180}));
 // Content may finish loading mid-transition. Settle to auto rather than clipping it.
 if(win.ResizeObserver){let first=true;observer=new win.ResizeObserver(()=>{if(first){first=false;return;}settle();});for(const child of children())observer.observe(child);}
 height.finished.then(()=>settle()).catch(()=>{});return handle;
}
export function installExpandableMotion(doc=document){
 const win=doc.defaultView,active=new Map();
 const click=event=>{const summary=event.target.closest?.('summary');if(!summary||summary.parentElement?.tagName!=='DETAILS'||event.defaultPrevented||event.target.closest('a,button,input,select,textarea'))return;
  const details=summary.parentElement;if(details.hasAttribute('data-motion-ignore'))return;
  event.preventDefault();const old=active.get(details),expanded=!(old?.expanded??details.open),before=details.getBoundingClientRect().height;
  old?.motion.cancel(false);old?.restoreInert();details.open=true;
  const children=()=>[...details.children].filter(child=>child!==summary),saved=children().map(child=>[child,child.inert]);
  if(!expanded&&details.contains(doc.activeElement)&&doc.activeElement!==summary)summary.focus({preventScroll:true});
  for(const [child]of saved)child.inert=!expanded;
  summary.setAttribute('aria-expanded',String(expanded));details.dataset.expandState=expanded?'open':'closed';
  // Keep native semantics open during closing, then close at the visual endpoint.
  const endHeight=expanded?details.getBoundingClientRect().height:summary.getBoundingClientRect().height+parseFloat(win.getComputedStyle(details).paddingTop||0)+parseFloat(win.getComputedStyle(details).paddingBottom||0);
  let motion;const finish=()=>{details.open=expanded;for(const [child,inert]of saved)child.inert=inert;active.delete(details);};
  // Measure using temporary inline height; the animation is removed back to auto.
  details.style.height=before+'px';motion=animateMeasuredLayout(details,()=>{details.style.height=endHeight+'px';},{children,finish:()=>{details.style.height='';finish();}});details.style.height='';
  if(running.has(details))active.set(details,{expanded,motion,restoreInert:()=>{for(const [child,inert]of saved)child.inert=inert;}});
 };
 const clean=(changes=[])=>{for(const [el,item]of [...running])if(!el.isConnected||el.closest('[hidden]')||changes.some(change=>change.type==='childList'&&el.contains(change.target)))item.cancel();};
 const observer=new win.MutationObserver(clean);observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
 const settle=()=>{for(const item of [...running.values()])item.cancel();};
 const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)'),change=()=>{if(reduced.matches)settle();};
 doc.addEventListener('click',click);win.addEventListener('pagehide',settle);reduced?.addEventListener?.('change',change);
 return {destroy(){settle();observer.disconnect();doc.removeEventListener('click',click);win.removeEventListener('pagehide',settle);reduced?.removeEventListener?.('change',change);}};
}
