import {seasonSymbolKey} from '../data/seasonSymbols.js';
const shapes={
 // Reference: https://overwatch.blizzard.com/en-us/heroes/hudson/
 // Segmented mechanical umbrella, hooked shaft and a detective's inspection lens.
 'hudson-insignia':[
  ['path',{d:'m4.5 19 3-6.5 6.5-5h12l6.5 5 3 6.5-5.5-2-5 2-5-2-5 2-5-2Z',fill:'currentColor','fill-opacity':'.18'}],
  ['path',{d:'M20 4v3.5m0 1v8M14 8l-3 9M26 8l3 9',opacity:'.85'}],
  ['path',{d:'M20 19v10a5 5 0 0 0 10 0v-2'}],
  ['circle',{cx:'11.5',cy:'27',r:'4.5',fill:'currentColor','fill-opacity':'.09'}],
  ['path',{d:'m8.2 30.3-4 4.2','stroke-width':'2.3'}]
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
