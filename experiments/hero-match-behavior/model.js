import {HERO_MATCH_PROFILES} from '../../src/data/heroMatchProfiles.js';
import {PLAY_DIMENSIONS as play,BEHAVIOR_DIMENSIONS as behavior} from '../../src/data/heroMatchQuestions.js';
import {BEHAVIOR_AUDIT} from './proposals.js';
export const AXES=[...play,...behavior];
export function proposedProfiles(){return HERO_MATCH_PROFILES.map(h=>{const values=BEHAVIOR_AUDIT[h.key]?.[0];if(!values||values.length!==5)throw Error('Missing audit '+h.key);return {...h,traits:{...h.traits,...Object.fromEntries(behavior.map((k,i)=>[k,values[i]]))}};});}
export function components(user,hero,{playWeight=.6,maxMode='all'}={}){
 if(!Number.isFinite(playWeight)||playWeight<0||playWeight>1||!['all','active','weighted'].includes(maxMode))throw Error('Invalid experiment policy');
 let p=0,b=0,mp=0,mb=0,mean=0,large=0;
 for(const k of AXES){if(![user[k],hero[k]].every(v=>Number.isFinite(v)&&v>=0&&v<=100))throw Error('Invalid trait');const g=Math.abs(user[k]-hero[k])/100;mean+=g;large+=g>=.5;if(play.includes(k)){p+=g*g;mp=Math.max(mp,g);}else{b+=g*g;mb=Math.max(mb,g);}}
 const behaviorWeight=1-playWeight,base=Math.sqrt(playWeight*p/play.length+behaviorWeight*b/behavior.length);
 const max=maxMode==='all'?Math.max(mp,mb):maxMode==='active'?Math.max(playWeight?mp:0,behaviorWeight?mb:0):Math.max(playWeight*mp,behaviorWeight*mb)/Math.max(playWeight,behaviorWeight);
 const distance=.85*base+.15*max;
 return {base,distance,max,playMax:mp,behaviorMax:mb,playRMS:Math.sqrt(p/play.length),behaviorRMS:Math.sqrt(b/behavior.length),mean:mean/11,large,score:100*(1-distance)};
}
export function rankTraits(user,profiles=HERO_MATCH_PROFILES,policy){return profiles.map(hero=>({key:hero.key,role:hero.role,...components(user,hero.traits,policy)})).sort((a,b)=>a.distance-b.distance||a.key.localeCompare(b.key,'en'));}
