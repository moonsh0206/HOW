import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {HERO_MATCH_PROFILES} from '../src/data/heroMatchProfiles.js';
import {HERO_MATCH_QUESTIONS} from '../src/data/heroMatchQuestions.js';
import {matchHeroes,userTraits,traitDistance,distanceComponents,HERO_MATCH_VERSION,HERO_MATCH_V10} from '../src/domain/heroMatch.js';
export function analyzeHeroMatch({samples=20000,seed=49371,version=HERO_MATCH_VERSION}={}){
 const match=a=>matchHeroes(a,undefined,{version});const distance=(a,b)=>version===HERO_MATCH_V10?traitDistance(a,b):distanceComponents(a,b).adjustedDistance;
 let value=seed;const random=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/2**32;},answer=()=>Array.from({length:16},()=>Math.floor(random()*4));
 const counts=Object.fromEntries(HERO_MATCH_PROFILES.map(p=>[p.key,0])),witnesses={},sensitivity=Array(16).fill(0);
 for(let n=0;n<samples;n++){const a=answer(),r=match(a).top[0].hero.key;counts[r]++;witnesses[r]??=a;if(n<500)for(let i=0;i<16;i++){const b=[...a];b[i]=(b[i]+1)%4;if(match(b).top[0].hero.key!==r)sensitivity[i]++;}}
 for(const target of HERO_MATCH_PROFILES){if(witnesses[target.key])continue;
  const loss=a=>{const traits=userTraits(a),targetDistance=distance(traits,target.traits);return targetDistance-Math.min(...HERO_MATCH_PROFILES.filter(h=>h.key!==target.key).map(h=>distance(traits,h.traits)));};
  for(let restart=0;restart<40&&!witnesses[target.key];restart++){let a=answer(),score=loss(a);for(let step=0;step<12;step++){let next=a,best=score;for(let i=0;i<16;i++)for(let option=0;option<4;option++){if(option===a[i])continue;const b=[...a];b[i]=option;const test=loss(b);if(test<best-1e-12){best=test;next=b;}}if(next===a)break;a=next;score=best;if(match(a).top[0].hero.key===target.key){witnesses[target.key]=a;break;}}}
 }
 return {version,seed,samples,reachable:Object.keys(witnesses).length,roster:HERO_MATCH_PROFILES.length,counts,witnesses,sensitivity:sensitivity.map((count,index)=>({question:HERO_MATCH_QUESTIONS[index].id,changed:count,samples:500,rate:count/500})),unreachable:HERO_MATCH_PROFILES.filter(h=>!witnesses[h.key]).map(h=>h.key)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const result=analyzeHeroMatch();fs.mkdirSync('docs/qa/hero-match',{recursive:true});fs.writeFileSync('docs/qa/hero-match/distribution-v11.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,witnesses:undefined},null,2));}
