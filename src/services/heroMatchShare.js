import {resultCode,HERO_MATCH_VERSION} from '../domain/heroMatch.js';
import {localizedURL} from '../i18n/routes.js';
import {getLanguage} from '../i18n/i18n.js';
import {matchLocalized as l,matchText as m} from '../i18n/heroMatch.js';
import {buildHeroMatchAnalysis} from '../models/heroMatchAnalysisModel.js';
export function heroMatchShareURL(answers,{base=import.meta.env?.BASE_URL??'/',origin=location.origin,version=HERO_MATCH_VERSION}={}){
 const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(origin).hostname);
 if(local){origin=import.meta.env?.VITE_SITE_ORIGIN??'https://moonsh0206.github.io';if(base==='/')base='/HOW/';}
 return new URL(localizedURL('#/find-your-hero/result/'+resultCode(answers,version),getLanguage(),base),origin).href;
}
// Deliberately uses only HOW-authored typography/geometry, not third-party game art.
export async function downloadHeroMatchCard(result,url,{document:doc=document}={}){
 await doc.fonts?.ready;
 const canvas=doc.createElement('canvas');canvas.width=1200;canvas.height=630;const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable');const hero=result.top[0].hero;
 c.fillStyle='#0d1421';c.fillRect(0,0,1200,630);const g=c.createLinearGradient(0,0,1200,630);g.addColorStop(0,hero.color+'44');g.addColorStop(1,'#0d142100');c.fillStyle=g;c.fillRect(0,0,1200,630);c.strokeStyle=hero.color;c.lineWidth=2;c.strokeRect(30,30,1140,570);
 c.font='600 24px sans-serif';c.fillStyle=hero.color;c.fillText('HOW / FIND YOUR HERO',70,90);c.fillStyle='#f5f6fa';c.font='700 56px sans-serif';c.fillText(l(hero.title),70,205,1060);c.font='500 42px sans-serif';c.fillText(l(hero.name),70,275);c.font='700 108px sans-serif';c.fillStyle=hero.color;c.fillText(result.top[0].score.toFixed(1)+'%',70,415);c.font='24px sans-serif';c.fillText(m('match'),75,460);c.fillStyle='#b6c0d1';c.font='18px sans-serif';c.fillText('HOW Hero Match v'+result.version.split('.').slice(0,2).join('.')+' · '+m('disclaimer'),70,545,1060);c.fillText(new URL(url).origin+new URL(url).pathname,70,575,1060);
 const features=buildHeroMatchAnalysis(result.traits,hero,getLanguage()).strengths;
 c.font='500 21px sans-serif';c.fillStyle='#d5deec';features.forEach((feature,i)=>c.fillText('◇ '+feature.title,640,340+i*46,470));
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Canvas unavailable');const objectURL=URL.createObjectURL(blob),a=doc.createElement('a');a.href=objectURL;a.download='HOW-'+hero.key+'-match.png';a.click();setTimeout(()=>URL.revokeObjectURL(objectURL),1000);return blob;
}
