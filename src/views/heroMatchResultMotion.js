import {motionTiming} from '../ui/motion.js';
export function createHeroMatchResultMotion(root,{animate=true,defer=false,window:win=root.ownerDocument.defaultView}={}){
 let frame=null,disposed=false,started=false;const value=root.querySelector('[data-match-score]'),target=Number(value?.dataset.matchScore),reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 const polygons=[...root.querySelectorAll('.match-radar-user,.match-radar-hero')].map(el=>({el,points:el.getAttribute('points').split(' ').map(p=>p.split(',').map(Number))}));
 const dots=[...root.querySelectorAll('.match-radar-dot')].map(el=>({el,x:Number(el.getAttribute('cx')),y:Number(el.getAttribute('cy'))}));
 const bars=[...root.querySelectorAll('.match-core-bar i')].map(el=>({el,value:Number(el.style.transform.match(/[\d.]+/)?.[0])}));
 const paint=t=>{for(const {el,points}of polygons)el.setAttribute('points',points.map(([x,y])=>`${180+(x-180)*t},${154+(y-154)*t}`).join(' '));for(const {el,x,y}of dots){el.setAttribute('cx',180+(x-180)*t);el.setAttribute('cy',154+(y-154)*t);}for(const b of bars)b.el.style.transform=`scaleX(${b.value*t})`;if(value)value.textContent=(target*t).toFixed(1)+'%';};
 const finish=()=>{if(frame!==null)win.cancelAnimationFrame(frame);frame=null;paint(1);root.classList.remove('match-result-animate','match-result-prepared');};
 const canAnimate=()=>animate&&!reduced?.matches&&win.requestAnimationFrame&&Number.isFinite(target);
 // Prepare detached DOM before insertion; a cinematic may hold this state behind black.
 if(canAnimate()){root.classList.add('match-result-animate');if(defer)root.classList.add('match-result-prepared');paint(0);}
 function start(){if(disposed||started)return;started=true;root.classList.remove('match-result-prepared');if(!canAnimate()){finish();return;}let startTime;const duration=motionTiming(root,'result').duration;const tick=time=>{if(disposed)return;if(root.ownerDocument.hidden){finish();return;}startTime??=time;const t=Math.min(1,(time-startTime)/Math.max(1,duration));paint(1-(1-t)**3);if(t<1)frame=win.requestAnimationFrame(tick);else finish();};frame=win.requestAnimationFrame(tick);}
 if(!defer)start();
 const change=()=>{if(reduced.matches)finish();};reduced?.addEventListener?.('change',change);return {start,destroy(){disposed=true;finish();reduced?.removeEventListener?.('change',change);}};
}
// The caller races this against the overlay's bounded preparation deadline.
export function prepareHeroMatchResultImage(root){const image=root.querySelector('.match-result-art img');if(!image)return;image.loading='eager';if(typeof image.decode==='function')return image.decode().catch(()=>{});if(image.complete)return;return new Promise(resolve=>{const done=()=>{image.removeEventListener('load',done);image.removeEventListener('error',done);resolve();};image.addEventListener('load',done,{once:true});image.addEventListener('error',done,{once:true});});}
