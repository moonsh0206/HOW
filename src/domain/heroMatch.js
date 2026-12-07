import { HERO_MATCH_PROFILES } from '../data/heroMatchProfiles.js';
import { HERO_MATCH_QUESTIONS, PLAY_DIMENSIONS, BEHAVIOR_DIMENSIONS } from '../data/heroMatchQuestions.js';

export const HERO_MATCH_VERSION = '1.0.0';
export const HERO_MATCH_WEIGHTS = Object.freeze({play:.6,behavior:.4});
export function validateAnswers(answers){
 if(!Array.isArray(answers)||answers.length!==16||answers.some(a=>!Number.isInteger(a)||a<0||a>3))throw Error('Invalid quiz answers');
 return answers;
}
export function answerCode(answers){return validateAnswers(answers).join('');}
export function decodeAnswers(code){if(!/^[0-3]{16}$/.test(code??''))throw Error('Invalid result link');return [...code].map(Number);}
export function userTraits(answers){
 validateAnswers(answers);const values={},weights={};
 HERO_MATCH_QUESTIONS.forEach((q,i)=>{for(const [key,value]of Object.entries(q.options[answers[i]].traits)){const weight=q.weights[key]??1;values[key]=(values[key]??0)+value*weight;weights[key]=(weights[key]??0)+weight;}});
 return Object.fromEntries([...PLAY_DIMENSIONS,...BEHAVIOR_DIMENSIONS].map(k=>[k,values[k]/weights[k]]));
}
export function traitDistance(a,b){
 const mean=keys=>keys.reduce((sum,k)=>sum+((a[k]-b[k])/100)**2,0)/keys.length;
 return HERO_MATCH_WEIGHTS.play*mean(PLAY_DIMENSIONS)+HERO_MATCH_WEIGHTS.behavior*mean(BEHAVIOR_DIMENSIONS);
}
export function matchHeroes(answers,profiles=HERO_MATCH_PROFILES){
 const traits=userTraits(answers),ranked=profiles.map(hero=>({hero,distance:traitDistance(traits,hero.traits)})).sort((a,b)=>a.distance-b.distance||a.hero.key.localeCompare(b.hero.key,'en'));
 for(const row of ranked)row.score=Math.round((1-Math.sqrt(row.distance))*1000)/10;
 return {version:HERO_MATCH_VERSION,traits,ranked,top:ranked.slice(0,3),roles:Object.fromEntries(['tank','damage','support'].map(role=>[role,ranked.find(row=>row.hero.role===role)]))};
}
