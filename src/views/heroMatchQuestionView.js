import {node,m,l,matchButton} from './heroMatchCommon.js';
import {HERO_MATCH_QUESTIONS} from '../data/heroMatchQuestions.js';
export function renderHeroMatchQuestion(state){
 const q=HERO_MATCH_QUESTIONS[state.index],screen=node('div',undefined,'match-question match-enter');screen.dataset.swipeIgnore='';
 const meta=node('div',undefined,'match-progress-meta');meta.append(node('span','FIND YOUR HERO'),node('span',`${String(state.index+1).padStart(2,'0')} / 16`));
 const progress=node('progress');progress.max=16;progress.value=state.answers.filter(a=>a!==null).length;progress.setAttribute('aria-label',m('nav'));const title=node('h1',l(q.prompt));title.tabIndex=-1;title.id='match-question-title';
 const group=node('div',undefined,'match-options');group.setAttribute('role','radiogroup');group.setAttribute('aria-labelledby',title.id);
 q.options.forEach((option,i)=>{const button=matchButton(l(option.label),'answer','match-option');button.dataset.answer=i;button.tabIndex=state.answers[state.index]===i||state.answers[state.index]===null&&i===0?0:-1;button.setAttribute('role','radio');button.setAttribute('aria-checked',String(state.answers[state.index]===i));button.append(node('span',String.fromCharCode(65+i),'match-option-letter'));group.append(button);});
 const controls=node('div',undefined,'match-question-controls'),previous=matchButton(m('previous'),'previous'),next=matchButton(m(state.index===15?'finish':'next'),'next','match-primary');previous.disabled=state.index===0;next.disabled=state.answers[state.index]===null;controls.append(previous,next);screen.append(meta,progress,title,group,controls);return screen;
}
