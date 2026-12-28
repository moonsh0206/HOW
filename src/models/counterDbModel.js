import {safeImage} from './heroModel.js';

const roles=new Set(['tank','damage','support']);
const id=/^[a-z0-9-]+$/;

export function validateCounterDb(db,activeHeroes=null){
 if(!/^how-counter-v\d+\.\d+$/.test(db?.version??'')||!Array.isArray(db.heroes))throw new Error('Invalid HOW counter DB');
 const targets=new Set(),relations=new Set();let priority=0,conditional=0;
 for(const target of db.heroes){
  if(!id.test(target?.heroKey??'')||!roles.has(target.role)||targets.has(target.heroKey)||!Array.isArray(target.priority)||!Array.isArray(target.conditional))throw new Error('Invalid counter target');
  targets.add(target.heroKey);
  const local=new Set();
  for(const tier of ['priority','conditional'])for(const counter of target[tier]){
   if(typeof counter!=='string'||!id.test(counter)||counter===target.heroKey||local.has(counter))throw new Error(`Invalid counter relation: ${target.heroKey}/${counter}`);
   local.add(counter);relations.add(`${target.heroKey}:${counter}`);
   if(tier==='priority')priority++;else conditional++;
  }
 }
 if([...db.heroes].some(target=>[...target.priority,...target.conditional].some(key=>!targets.has(key)))||
    db.counts?.heroes!==targets.size||db.counts?.priority!==priority||db.counts?.conditional!==conditional||relations.size!==priority+conditional)throw new Error('Counter roster or totals mismatch');
 if(activeHeroes){
  const expected=new Map(activeHeroes.map(hero=>[hero.key,hero.role]));
  if(expected.size!==targets.size||db.heroes.some(hero=>expected.get(hero.heroKey)!==hero.role))throw new Error('Active hero roster differs from counter DB');
 }
 return {heroes:targets.size,priority,conditional,relations:relations.size};
}

export function selectCounterDb(db,heroKey,heroes,reasons=new Map()){
 const names=new Map((Array.isArray(heroes)?heroes:[]).filter(hero=>hero?.key&&hero?.name).map(hero=>[hero.key,hero]));
 const target=db.heroes.find(hero=>hero.heroKey===heroKey);
 const join=(targetKey,counterKey,tier)=>{
  const hero=names.get(counterKey);
  if(!hero)return null;
  const legacy=reasons.get(`${targetKey}:${counterKey}`);
  return {heroKey:counterKey,targetHeroKey:targetKey,name:hero.name,portrait:safeImage(hero.portrait),
   tier,reason:legacy?.reason??null,sourceUrl:`https://overwatch.blizzard.com/en-us/heroes/${counterKey}/`,
   abilitySources:[`https://overwatch.blizzard.com/en-us/heroes/${targetKey}/`,`https://overwatch.blizzard.com/en-us/heroes/${counterKey}/`],
   status:'candidate',sourceReview:target?.sourceReview??'미검수',sourceVersion:db.version};
 };
 const counteredBy=target?[...target.priority.map(key=>join(heroKey,key,'priority')),...target.conditional.map(key=>join(heroKey,key,'conditional'))].filter(Boolean):[];
 const counters=db.heroes.flatMap(other=>[...other.priority.map(key=>[key,'priority']),...other.conditional.map(key=>[key,'conditional'])].filter(([key])=>key===heroKey).map(([,tier])=>join(other.heroKey,other.heroKey,tier))).filter(Boolean);
 return {heroKey,counteredBy,counters,pendingCount:target?.sourceReview==='미검수'?counteredBy.length:0,sourceVersion:db.version};
}
