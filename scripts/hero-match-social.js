import {pagesBase} from './pages-base.js';
export const HERO_MATCH_SOCIAL={
 ko:{title:'나만의 영웅 찾기 · HOW',description:'당신에게 가장 잘 맞는 오버워치 영웅은 누구일까요? 16개의 질문으로 나만의 영웅을 찾아보세요!',alt:'나만의 영웅 찾기 · HOW 대표 이미지',headline:'나만의 영웅 찾기',intro:'당신 안에 숨겨진 영웅을 만나보세요.',locale:'ko_KR'},
 en:{title:'Find Your Hero · HOW',description:'Which Overwatch hero fits you best? Discover your hero through 16 questions!',alt:'Find Your Hero · HOW cover image',headline:'Find Your Hero',intro:'Meet the hero within you.',locale:'en_US'},
 ja:{title:'自分に合うヒーロー診断 · HOW',description:'あなたに最も合うオーバーウォッチのヒーローは？16の質問で自分に合うヒーローを見つけよう！',alt:'自分に合うヒーロー診断 · HOW のカバー画像',headline:'自分に合う\nヒーロー診断',intro:'あなたの中のヒーローに出会おう。',locale:'ja_JP'}
};
export function heroMatchSocialMetadata({language,base='/HOW/',origin='https://moonsh0206.github.io'}={}){
 const copy=HERO_MATCH_SOCIAL[language];if(!copy)throw Error('Unsupported Hero Match social language');pagesBase(base);const site=new URL(origin);if(site.protocol!=='https:'||site.username||site.password)throw Error('Social metadata needs a public HTTPS origin');
 const url=new URL(`${base}${language}/find-your-hero`,site.origin).href,image=new URL(`${base}assets/hero-match/social/cover-${language}.png`,site.origin).href;
 return {copy,title:copy.title,description:copy.description,properties:{'og:title':copy.title,'og:description':copy.description,'og:type':'website','og:url':url,'og:site_name':'HOW · HUB OVERWATCH','og:locale':copy.locale,'og:image':image,'og:image:secure_url':image,'og:image:type':'image/png','og:image:width':'1200','og:image:height':'630','og:image:alt':copy.alt},names:{'twitter:card':'summary_large_image','twitter:title':copy.title,'twitter:description':copy.description,'twitter:image':image,'twitter:image:alt':copy.alt}};
}
export function applyHeroMatchSocialMetadata(doc,options){const meta=heroMatchSocialMetadata(options);doc.title=meta.title;doc.querySelector('meta[name=description]').content=meta.description;for(const [attribute,values]of [['property',meta.properties],['name',meta.names]])for(const [key,value]of Object.entries(values)){let node=doc.querySelector(`meta[${attribute}="${key}"]`);if(!node){node=doc.createElement('meta');node.setAttribute(attribute,key);doc.head.append(node);}node.content=value;}return meta;}
