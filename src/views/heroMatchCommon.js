import {node,image} from './dom.js';
import {matchText as m,matchLocalized as l} from '../i18n/heroMatch.js';
export {node,m,l};
export function matchButton(text,action,className=''){const b=node('button',text,'match-button '+className);b.type='button';b.dataset.matchAction=action;return b;}
export function heroArt(hero,{full=false}={}){const url=full&&hero.art?(import.meta.env?.BASE_URL??'/')+hero.art:hero.portrait;const img=node('img',undefined,'match-hero-art');img.src=url;let fallback=false;img.addEventListener('error',()=>{if(!fallback&&hero.portrait&&img.getAttribute('src')!==hero.portrait){fallback=true;img.src=hero.portrait;}else{img.removeAttribute('src');img.classList.add('match-art-unavailable');}});img.alt=l(hero.name);img.decoding='async';if(full)img.loading='eager';return img;}
export function matchHeading(title,eyebrow='FIND YOUR HERO'){const head=node('header',undefined,'match-heading');head.append(node('p',eyebrow,'eyebrow'),node('h1',title));return head;}
