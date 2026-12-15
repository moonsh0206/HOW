export const SHOP_VERSION=1;
export const SHOP_MAX_AGE=12*60*60*1000;
const iso=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?value:null;
export function httpsURL(value,hosts){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(!hosts||hosts.includes(u.hostname))?u.href:null;}catch{return null;}
}
const priceNumber=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
const imageURL=value=>httpsURL(typeof value==='string'?value:value?.url??value?.src);
export function shopImageCandidates(item){
 const result=[];
 const add=value=>{const values=Array.isArray(value)?[...value]:[value];
  // Prefer landscape variants when the feed supplies their dimensions.
  values.sort((a,b)=>Math.abs((a?.width/a?.height||1.8)-1.8)-Math.abs((b?.width/b?.height||1.8)-1.8));
  for(const entry of values){const url=imageURL(entry);if(url&&!result.includes(url))result.push(url);}
 };
 const images=item?.images??{};for(const key of ['card','render','icon'])add(images[key]);
 const contents=Array.isArray(item?.contents)?item.contents.filter(child=>!(/\b(coins?|currency|battle pass|tiers?|tier skips?)\b/i.test((child?.type??'')+' '+(child?.name??'')))):[];
 contents.sort((a,b)=>Number(/skin/i.test(b?.type??''))-Number(/skin/i.test(a?.type??'')));
 for(const child of contents){for(const key of ['card','render','icon'])add(child?.images?.[key]);add(child?.image);if(Array.isArray(child?.images))add(child.images);}
 return result;
}
export function localizedShopName(item,language,catalog){
 const api=item.localizedNames?.[language];if(typeof api==='string'&&api.trim())return api;
 const local=catalog?.schemaVersion===1?catalog.items?.[item.itemKey]:null;
 const text=local?.originalName===item.name?local.names?.[language]:null;
 return typeof text==='string'&&text.trim()?text:item.name;
}
function localizedNames(item){
 return Object.fromEntries(['ko','en','ja'].flatMap(lang=>{
  const locale={ko:'ko-KR',en:'en-US',ja:'ja-JP'}[lang];
  const value=item.localizedNames?.[lang]??item.names?.[lang]??item.localizations?.[locale]?.name;
  return typeof value==='string'&&value.trim()?[[lang,value]]:[];
 }));
}
export function normalizeShop(raw,{now=Date.now(),previous=null}={}){
 const data=raw?.data;
 if(data?.game!=='overwatch'||!Array.isArray(data.sections)||typeof data.stale!=='boolean'||!iso(data.updatedAt))throw Error('Invalid shop response');
 const attribution=httpsURL(raw.meta?.attribution?.url,['itemshop.gg']);if(!attribution)throw Error('Missing shop attribution');
 const all=data.sections.filter(s=>s&&s.upcoming!==true&&Array.isArray(s.items)).flatMap(s=>s.items);
 const seen=new Map(),history=Object.assign(Object.create(null),previous?.history??{});
 for(const i of all){
  if(!i||typeof i.itemKey!=='string'||typeof i.name!=='string'||i.soldOut===true)continue;
  const until=iso(i.availability?.until),from=iso(i.availability?.from);
  if(i.availability?.until&&!until||i.availability?.from&&!from)continue;
  if(until&&Date.parse(until)<=now||from&&Date.parse(from)>now)continue;
  const contents=Array.isArray(i.contents)?i.contents:[];
  // A bundle must explicitly contain a skin, or itself be named/typed as a skin.
  if(!/\bskins?\b/i.test([i.type,i.name,...contents.map(c=>c.type)].join(' ')))continue;
  const sourceUrl=httpsURL(i.sourceUrl,['us.shop.battle.net','eu.shop.battle.net','kr.shop.battle.net','shop.battle.net']);if(!sourceUrl)continue;
  const amount=priceNumber(i.price?.amount),regular=priceNumber(i.price?.regular),currency=typeof i.price?.currency==='string'?i.price.currency:null;
  const discount=amount!==null&&regular!==null&&regular>0&&regular>amount?Math.round((1-amount/regular)*100):null;
  const known=history[i.itemKey],returned=!!known&&known.present===false;
  const isNew=typeof i.badge==='string'&&/^new$/i.test(i.badge.trim());
  seen.set(i.itemKey,{id:i.id??i.itemKey,itemKey:i.itemKey,name:i.name,localizedNames:localizedNames(i),type:i.type??null,rarity:i.rarity??null,price:{amount,regular,currency},discount,status:isNew?'new':discount!==null?'sale':returned||known?.returned?'returning':null,images:{card:imageURL(i.images?.card),render:imageURL(i.images?.render),icon:imageURL(i.images?.icon)},imageCandidates:shopImageCandidates(i),availability:{from,until},sourceUrl,contents:contents.map(c=>({name:c.name??null,type:c.type??null,itemKey:c.itemKey??null,image:imageURL(c.image),images:{card:imageURL(c.images?.card),render:imageURL(c.images?.render),icon:imageURL(c.images?.icon)}})),heroKeys:[]});
 }
 for(const [key,value] of Object.entries(history))history[key]={...value,present:seen.has(key)};
 for(const key of seen.keys())history[key]={firstSeen:history[key]?.firstSeen??new Date(now).toISOString(),present:true,returned:seen.get(key).status==='returning'};
 return {schemaVersion:SHOP_VERSION,contentVersion:2,checkedAt:new Date(now).toISOString(),updatedAt:data.updatedAt,stale:data.stale,imagesEnabled:previous?.imagesEnabled===true,attribution:{url:attribution,text:'Data from itemshop.gg'},items:[...seen.values()].sort((a,b)=>Number(b.status==='new')-Number(a.status==='new')||Number(b.discount!==null)-Number(a.discount!==null)||a.name.localeCompare(b.name,'en')),history};
}
export function shopItems(snapshot,now=Date.now()){
 if(snapshot?.schemaVersion!==SHOP_VERSION||!Array.isArray(snapshot.items)||!httpsURL(snapshot.attribution?.url,['itemshop.gg']))return [];
 return snapshot.items.filter(i=>i&&typeof i.name==='string'&&httpsURL(i.sourceUrl,['us.shop.battle.net','eu.shop.battle.net','kr.shop.battle.net','shop.battle.net'])&&(!i.availability?.until||Date.parse(i.availability.until)>now));
}
export function shopStale(snapshot,now=Date.now()){return snapshot?.stale!==false||!iso(snapshot.checkedAt)||now-Date.parse(snapshot.checkedAt)>SHOP_MAX_AGE;}
