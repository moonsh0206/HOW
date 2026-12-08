// CSS is the theming authority; deterministic defaults also support tests/unsupported hosts.
export const MOTION_EASING={enter:'cubic-bezier(.22,1,.36,1)',exit:'cubic-bezier(.4,0,1,1)',state:'cubic-bezier(.2,.7,.2,1)'};
export const MOTION_DURATION={press:120,hover:180,tab:220,tooltip:180,disclosure:300,content:280,pageEnter:280,pageExit:140,swipeEnter:270,swipeExit:160,chart:550,result:800,questionIn:190,questionOut:110};
const kebab=s=>s.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
export function motionTiming(element,name,{easing='enter'}={}){
 if(!(name in MOTION_DURATION))throw Error('Unknown HOW motion preset');
 let duration=MOTION_DURATION[name],curve=MOTION_EASING[easing];
 try{const css=element.ownerDocument.defaultView.getComputedStyle(element);const value=css.getPropertyValue('--motion-'+kebab(name)).trim(),n=parseFloat(value);if(Number.isFinite(n)&&n>=0&&/m?s$/.test(value))duration=n*(value.endsWith('ms')?1:1000);curve=css.getPropertyValue('--ease-'+easing).trim()||curve;}catch{/* Unconnected/unit-test host: final data is independent of animation. */}
 return {duration,easing:curve};
}
