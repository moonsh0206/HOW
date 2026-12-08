import {motionTiming} from '../ui/motion.js';
﻿export function createHeroMatchResultMotion(root,{animate=true,window:win=root.ownerDocument.defaultView}={}){
 let frame=null,disposed=false;const value=root.querySelector('[data-match-score]'),target=Number(value?.dataset.matchScore),reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 const polygons=[...root.querySelectorAll('.match-radar-user,.match-radar-hero')].map(el=>({el,points:el.getAttribute('points').split(' ').map(p=>p.split(',').map(Number))}));
 const dots=[...root.querySelectorAll('.match-radar-dot')].map(el=>({el,x:Number(el.getAttribute('cx')),y:Number(el.getAttribute('cy'))}));
 const bars=[...root.querySelectorAll('.match-core-bar i')].map(el=>({el,transform:el.style.transform,value:Number(el.style.transform.match(/[\d.]+/)?.[0])}));
 const paint=t=>{for(const {el,points}of polygons)el.setAttribute('points',points.map(([x,y])=>`${180+(x-180)*t},${154+(y-154)*t}`).join(' '));for(const {el,x,y}of dots){el.setAttribute('cx',180+(x-180)*t);el.setAttribute('cy',154+(y-154)*t);}for(const b of bars)b.el.style.transform=`scaleX(${b.value*t})`;if(value)value.textContent=(target*t).toFixed(1)+'%';};
 const finish=()=>{if(frame!==null)win.cancelAnimationFrame(frame);frame=null;paint(1);root.classList.remove('match-result-animate');};
 if(animate&&!reduced?.matches&&win.requestAnimationFrame&&Number.isFinite(target)){
  root.classList.add('match-result-animate');paint(0);let start;const duration=motionTiming(root,'result').duration;const tick=time=>{if(disposed)return;if(root.ownerDocument.hidden){finish();return;}start??=time;const t=Math.min(1,(time-start)/Math.max(1,duration));paint(1-(1-t)**3);if(t<1)frame=win.requestAnimationFrame(tick);else finish();};frame=win.requestAnimationFrame(tick);
 }
 const change=()=>{if(reduced.matches)finish();};reduced?.addEventListener?.('change',change);return {destroy(){disposed=true;finish();reduced?.removeEventListener?.('change',change);}};
}
