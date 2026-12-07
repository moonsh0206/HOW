import {node,m,matchButton,matchHeading} from './heroMatchCommon.js';
export function renderHeroMatchStart(state){
 const base=import.meta.env?.BASE_URL??'/',screen=node('div',undefined,'match-start');
 const hero=node('section',undefined,'match-cinematic-hero');hero.setAttribute('aria-labelledby','match-start-title');
 const background=node('div',undefined,'match-cinematic-background');background.setAttribute('aria-hidden','true');
 const parallax=node('div',undefined,'match-background-parallax'),motion=node('div',undefined,'match-background-motion'),picture=node('picture');
 const source=node('source');source.type='image/webp';source.srcset=`${base}assets/hero-match/ow2-action-960.webp 960w, ${base}assets/hero-match/ow2-action-1920.webp 1920w`;source.sizes='(max-width: 900px) 100vw, (max-width: 1440px) 96vw, 1440px';
 const image=node('img',undefined,'match-background-image');image.src=base+'assets/hero-match/ow2-action-original.png';image.alt='';image.width=1920;image.height=1080;image.loading='eager';image.decoding='async';image.setAttribute('fetchpriority','high');picture.append(source,image);motion.append(picture);parallax.append(motion);background.append(parallax);
 const overlay=node('div',undefined,'match-cinematic-overlay'),glow=node('div',undefined,'match-cinematic-glow'),particles=node('div',undefined,'match-cinematic-particles');
 for(const layer of [overlay,glow,particles])layer.setAttribute('aria-hidden','true');
 const dust=[{x:6,y:68,time:19,phase:-8,dx:12},{x:17,y:84,time:27,phase:-19,dx:-8},{x:57,y:58,time:23,phase:-4,dx:18},{x:76,y:76,time:31,phase:-23,dx:-14},{x:89,y:47,time:21,phase:-12,dx:10},{x:95,y:88,time:29,phase:-2,dx:-18}];
 for(const [i,d]of dust.entries()){const dot=node('i');for(const [key,value]of Object.entries({'dust-x':d.x+'%','dust-y':d.y+'%','dust-time':d.time+'s','dust-phase':d.phase+'s','dust-drift':d.dx+'px','dust-size':i%3===0?'3px':'2px'}))dot.style.setProperty('--'+key,value);particles.append(dot);}
 const copy=node('div',undefined,'match-cinematic-copy'),heading=matchHeading(m('headline'));heading.querySelector('h1').id='match-start-title';copy.append(heading,node('p',m('intro'),'match-intro'));
 const actions=node('div',undefined,'match-start-actions'),cta=node('div',undefined,'match-start-cta');
 const button=matchButton(state.answers.some(a=>a!==null)?m('continue'):m('cinematicStart'),'start','match-primary'),arrow=node('span','→','match-start-arrow');arrow.setAttribute('aria-hidden','true');button.append(arrow);cta.append(button);
 actions.append(cta,node('p',m('facts'),'match-facts'));copy.append(actions);
 const summary=node('p',m('cinematicSummary'),'match-cinematic-summary');hero.append(background,overlay,glow,particles,copy,summary);
 screen.append(hero,node('p',m('disclaimer'),'match-disclaimer match-science-note'),node('p',m('fanNotice'),'match-fan-notice'));return screen;
}
