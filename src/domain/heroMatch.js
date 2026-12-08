import { HERO_MATCH_PROFILES } from '../data/heroMatchProfiles.js';
import { HERO_MATCH_QUESTIONS, PLAY_DIMENSIONS, BEHAVIOR_DIMENSIONS } from '../data/heroMatchQuestions.js';

export const HERO_MATCH_V10 = '1.0.0';
export const HERO_MATCH_VERSION = '1.1.0';
export const HERO_MATCH_VERSIONS = Object.freeze([HERO_MATCH_V10,HERO_MATCH_VERSION]);
export const HERO_MATCH_LAMBDA = .15;
export const HERO_MATCH_WEIGHTS = Object.freeze({play:.6,behavior:.4});
export function validateAnswers(answers){
 if(!Array.isArray(answers)||answers.length!==16||answers.some(a=>!Number.isInteger(a)||a<0||a>3))throw Error('Invalid quiz answers');
 return answers;
}
export function answerCode(answers){return validateAnswers(answers).join('');}
export function decodeAnswers(code){if(!/^[0-3]{16}$/.test(code??''))throw Error('Invalid result link');return [...code].map(Number);}
export function resultCode(answers,version=HERO_MATCH_VERSION){if(!HERO_MATCH_VERSIONS.includes(version))throw Error('Unsupported quiz version');return (version===HERO_MATCH_V10?'':'v11-')+answerCode(answers);}
export function decodeResultCode(code){const version=String(code).startsWith('v11-')?HERO_MATCH_VERSION:HERO_MATCH_V10;return {version,answers:decodeAnswers(version===HERO_MATCH_VERSION?code.slice(4):code)};}
export function userTraits(answers){
 validateAnswers(answers);const values={},weights={};
 HERO_MATCH_QUESTIONS.forEach((q,i)=>{for(const [key,value]of Object.entries(q.options[answers[i]].traits)){const weight=q.weights[key]??1;values[key]=(values[key]??0)+value*weight;weights[key]=(weights[key]??0)+weight;}});
 return Object.fromEntries([...PLAY_DIMENSIONS,...BEHAVIOR_DIMENSIONS].map(k=>[k,values[k]/weights[k]]));
}
export function traitDistance(a,b){
 const mean=keys=>keys.reduce((sum,k)=>sum+((a[k]-b[k])/100)**2,0)/keys.length;
 return HERO_MATCH_WEIGHTS.play*mean(PLAY_DIMENSIONS)+HERO_MATCH_WEIGHTS.behavior*mean(BEHAVIOR_DIMENSIONS);
}
export function distanceComponents(a,b,lambda=HERO_MATCH_LAMBDA){
 if(!Number.isFinite(lambda)||lambda<0||lambda>1)throw Error('Invalid lambda');
 const gaps=[...PLAY_DIMENSIONS,...BEHAVIOR_DIMENSIONS].map(key=>{if(![a[key],b[key]].every(value=>Number.isFinite(value)&&value>=0&&value<=100))throw Error('Invalid trait');return Math.abs(a[key]-b[key])/100;});
 const squaredDistance=traitDistance(a,b),baseDistance=Math.sqrt(squaredDistance),maxGap=Math.max(...gaps),adjustedDistance=(1-lambda)*baseDistance+lambda*maxGap;
 return {squaredDistance,baseDistance,maxGap,adjustedDistance,meanGap:gaps.reduce((sum,v)=>sum+v,0)/gaps.length,largeGapCount:gaps.filter(v=>v>=.5).length};
}
function matchPolicy(answers,profiles,{version,lambda,legacy=false}){
 const traits=userTraits(answers),ranked=profiles.map(hero=>{const parts=distanceComponents(traits,hero.traits,legacy?0:lambda);return {hero,...parts,distance:legacy?parts.squaredDistance:parts.adjustedDistance};}).sort((a,b)=>a.distance-b.distance||a.hero.key.localeCompare(b.hero.key,'en'));
 for(const row of ranked){row.rawScore=100*(1-row.adjustedDistance);row.score=legacy?Math.round((1-row.baseDistance)*1000)/10:row.rawScore;}
 return {version,lambda:legacy?0:lambda,traits,ranked,top:ranked.slice(0,3),roles:Object.fromEntries(['tank','damage','support'].map(role=>[role,ranked.find(row=>row.hero.role===role)]))};
}
export function matchHeroes(answers,profiles=HERO_MATCH_PROFILES,{version=HERO_MATCH_VERSION,lambda}={}){
 if(!HERO_MATCH_VERSIONS.includes(version))throw Error('Unsupported quiz version');
 const legacy=version===HERO_MATCH_V10,policyLambda=legacy?0:HERO_MATCH_LAMBDA;
 if(lambda!==undefined&&lambda!==policyLambda)throw Error('Use experimentHeroMatch for alternative lambda');
 return matchPolicy(answers,profiles,{version,lambda:policyLambda,legacy});
}
export function experimentHeroMatch(answers,lambda,profiles=HERO_MATCH_PROFILES){
 if(!Number.isFinite(lambda)||lambda<0||lambda>1)throw Error('Invalid lambda');
 return matchPolicy(answers,profiles,{version:`${HERO_MATCH_VERSION}-experiment-${lambda}`,lambda});
}
export function matchHeroesV10(answers,profiles=HERO_MATCH_PROFILES){return matchHeroes(answers,profiles,{version:HERO_MATCH_V10});}
