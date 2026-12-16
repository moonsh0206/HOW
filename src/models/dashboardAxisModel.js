// Percent values stay in provider units. Tick steps are percentage points.
export function dashboardAxis(values){
 const valid=values.filter(v=>Number.isFinite(v)&&v>=0&&v<=100);
 if(!valid.length)return {min:0,max:100,step:20,ticks:[0,20,40,60,80,100]};
 const low=Math.min(...valid),high=Math.max(...valid),pad=Math.max(.015,(high-low)*.12);
 const lower=Math.max(0,low-pad),upper=Math.min(100,high+pad);
 const step=[.05,.1,.2,.5,1,2,5,10,20,25,50].find(s=>s>=(upper-lower)/5)??50;
 const min=Math.max(0,Math.floor((lower+1e-9)/step)*step),max=Math.min(100,Math.ceil((upper-1e-9)/step)*step);
 const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>Number((min+i*step).toFixed(4)));
 return {min,max,step,ticks};
}
