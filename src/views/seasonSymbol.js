import {seasonSymbolKey} from '../data/seasonSymbols.js';
const shapes={
 // Reference: https://overwatch.blizzard.com/en-us/heroes/hudson/
 // Brimmed crown, asymmetric side antennae, angular mask and luminous eye slits.
 'hudson-head':[
  ['path',{d:'M9.5 18.5 10.5 27l5 7.5 4.5 3 4.5-3 5-7.5 1-8.5',fill:'currentColor','fill-opacity':'.07'}],
  ['path',{d:'m10.5 13.5 2-9 5 2 7.5-1 3.5 8.5Z',fill:'currentColor','fill-opacity':'.19'}],
  ['path',{d:'m8.5 13.5-1-7 3 4M29 12l7-5-3 7.5',fill:'currentColor','fill-opacity':'.24'}],
  ['path',{d:'M3.5 14.5Q20 19 36.5 14.5l-2 3Q20 22 5.5 17.5Z',fill:'currentColor','fill-opacity':'.3'}],
  ['path',{d:'m12 22 5 1.5-1.5 1.5-3.5-1Zm11 1.5 5-1.5v2l-3.5 1Z',fill:'currentColor',stroke:'none'}],
  ['path',{d:'m15.5 30.5 4.5-1 4.5 1-2 3-2.5 1-2.5-1Z',fill:'currentColor','fill-opacity':'.55',stroke:'none'}]
 ],
 'competitive-trophy':[
  ['path',{d:'M13 7h14v9a7 7 0 0 1-14 0ZM13 10H7v5c0 4 4 6 8 6m12-11h6v5c0 4-4 6-8 6M20 23v7m-7 4h14m-11-4h8'}]
 ]
};
export function createSeasonSymbol(metadata,doc=document){
 const key=seasonSymbolKey(metadata),ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');
 for(const [name,value] of Object.entries({viewBox:'0 0 40 40',class:'event-symbol','aria-hidden':'true',focusable:'false',fill:'none',stroke:'currentColor','stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(name,value);
 svg.dataset.seasonSymbol=key;
 for(const [tag,attrs] of shapes[key]){const element=doc.createElementNS(ns,tag);for(const [name,value]of Object.entries(attrs))element.setAttribute(name,value);svg.append(element);}
 return svg;
}
