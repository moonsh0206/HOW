import {HERO_ULTIMATE_REVEALS} from '../data/heroUltimateReveals.js';
export function createHeroUltimateRevealService({heroDetails,catalog=HERO_ULTIMATE_REVEALS}={}){
 return {async get(heroKey){
  const entry=catalog[heroKey];if(!entry?.icon||!entry.mp4||!heroDetails)return null;
  const {detail}=await heroDetails.getHero(heroKey);
  if(detail?.key!==heroKey)return null;
  // Shared detail service supplies cache/pending-request deduplication. Never infer by position/name.
  const ability=detail.abilities.find(a=>a.icon===entry.icon);
  if(!ability||ability.video?.mp4!==entry.mp4)return null;
  const url=new URL(ability.video.mp4);if(url.protocol!=='https:'||url.hostname!=='blz-contentstack-assets.akamaized.net')return null;
  // Some provider WebM links identify another ability; do not silently fall back to them.
  return {heroKey,url:url.href,poster:ability.video.thumbnail,mobilePosition:entry.mobilePosition,mobileFraming:entry.mobileFraming};
 }};
}
