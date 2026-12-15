const time=value=>typeof value==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(value)?Date.parse(value):NaN;
function official(row){try{return row?.verificationStatus==='official'&&new URL(row.sourceUrl).protocol==='https:'&&new URL(row.sourceUrl).hostname==='overwatch.blizzard.com';}catch{return false;}}
export function liveEvent(data,now=Date.now()){
 if(!data||data.schemaVersion!==1)return null;
 const drive=data.competitiveDrive;
 if(drive?.active===true&&official(drive)&&drive.endVerification==='official'){
  const start=time(drive.startAt),end=time(drive.endAt);
  if(Number.isFinite(start)&&Number.isFinite(end)&&end>start&&now>=start&&now<end)return {kind:'drive',endAt:drive.endAt,startAt:drive.startAt,sourceUrl:drive.sourceUrl};
 }
 const season=data.competitiveSeason;
 if(season?.active!==true||!official(season)||!Number.isInteger(season.seasonNumber)||season.seasonNumber<1)return null;
 const start=time(season.startAt),date=season.startDate;
 if(Number.isFinite(start)?now<start:!/^\d{4}-\d{2}-\d{2}$/.test(date??'')||!Number.isFinite(Date.parse(date))||date>new Date(now).toISOString().slice(0,10))return null;
 const end=season.endVerification==='official'?time(season.endAt):NaN;
 const beginning=Number.isFinite(start)?start:Date.parse(date);
 if(Number.isFinite(end)&&(end<=beginning||now>=end))return null;
 return {kind:'season',seasonNumber:season.seasonNumber,startAt:Number.isFinite(start)?season.startAt:null,startDate:date??null,endAt:Number.isFinite(end)?season.endAt:null,featured:Number.isFinite(time(season.featuredUntil))&&now<time(season.featuredUntil),sourceUrl:season.sourceUrl};
}
export function eventCountdown(end,now=Date.now()){
 const total=Math.max(0,Math.ceil((Date.parse(end)-now)/1000));
 return {days:String(Math.floor(total/86400)).padStart(2,'0'),hours:String(Math.floor(total%86400/3600)).padStart(2,'0'),minutes:String(Math.floor(total%3600/60)).padStart(2,'0'),seconds:String(total%60).padStart(2,'0')};
}
export function eventElapsed(start,now=Date.now()){
 const timestamp=time(start);if(!Number.isFinite(timestamp)||now<timestamp)return null;
 const total=Math.floor((now-timestamp)/1000);
 return {days:String(Math.floor(total/86400)).padStart(2,'0'),hours:String(Math.floor(total%86400/3600)).padStart(2,'0'),minutes:String(Math.floor(total%3600/60)).padStart(2,'0'),seconds:String(total%60).padStart(2,'0')};
}
export function remainingParts(end,now=Date.now()){
 const minutes=Math.max(0,Math.ceil((Date.parse(end)-now)/60000));
 return {days:Math.floor(minutes/1440),hours:Math.floor(minutes%1440/60),minutes:minutes%60};
}
