// HOW-designed emblems, not official hero logos. Keep future seasons opt-in.
export const SEASON_HERO_SYMBOLS=Object.freeze({6:'hudson'});
export const HERO_SEASON_SYMBOLS=Object.freeze({hudson:'hudson-insignia'});
export function seasonSymbolKey({seasonNumber,newHeroKey}={}){
 const hero=newHeroKey??(Object.hasOwn(SEASON_HERO_SYMBOLS,seasonNumber)?SEASON_HERO_SYMBOLS[seasonNumber]:null);
 return Object.hasOwn(HERO_SEASON_SYMBOLS,hero)?HERO_SEASON_SYMBOLS[hero]:'competitive-trophy';
}
