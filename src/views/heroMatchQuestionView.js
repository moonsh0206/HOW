import {node,m,l,matchButton} from './heroMatchCommon.js';
import {HERO_MATCH_QUESTIONS} from '../data/heroMatchQuestions.js';
export function renderHeroMatchQuestion(state){
 const screen=node('div',undefined,'match-question');screen.dataset.swipeIgnore='';
 const ns='http://www.w3.org/2000/svg',frame=document.createElementNS(ns,'svg');frame.classList.add('match-quiz-frame');frame.setAttribute('viewBox','0 0 1000 1000');frame.setAttribute('preserveAspectRatio','none');frame.setAttribute('aria-hidden','true');
 for(const name of ['outer','inner','runner','wave']){const path=document.createElementNS(ns,'path');path.setAttribute('d',name==='inner'?'M30 13 H970 L987 30 V970 L970 987 H30 L13 970 V30 Z':'M24 3 H976 L997 24 V976 L976 997 H24 L3 976 V24 Z');path.setAttribute('pathLength','1000');path.setAttribute('vector-effect','non-scaling-stroke');path.classList.add('match-frame-'+name);frame.append(path);}screen.append(frame);
 const ornament=node('span',undefined,'match-frame-ornament');ornament.setAttribute('aria-hidden','true');screen.append(ornament);
 const home=matchButton(m('quizHome'),'quiz-home','match-quiz-home');screen.append(home);
 const meta=node('div',undefined,'match-progress-meta');meta.append(node('span','FIND YOUR HERO'),node('span',`${String(state.index+1).padStart(2,'0')} / 16`));
 const progress=node('progress',undefined,'sr-only');progress.max=16;progress.setAttribute('aria-label',m('nav'));const track=node('div',undefined,'match-progress-track');track.setAttribute('aria-hidden','true');track.append(node('span'));
 screen.append(meta,progress,track,node('div',undefined,'match-question-body'));updateHeroMatchQuestion(screen,state);const scene=node('section',undefined,'match-quiz-scene'),background=node('div',undefined,'match-quiz-background match-content-background');background.setAttribute('aria-hidden','true');scene.append(background,screen);return scene;
}
export function updateHeroMatchQuestion(screen,state){
 const q=HERO_MATCH_QUESTIONS[state.index],body=screen.querySelector('.match-question-body');screen.dataset.questionIndex=state.index;
 screen.querySelector('.match-progress-meta').lastElementChild.textContent=`${String(state.index+1).padStart(2,'0')} / 16`;
 const title=node('h1',l(q.prompt));title.tabIndex=-1;title.id='match-question-title';
 const group=node('div',undefined,'match-options');group.setAttribute('role','radiogroup');group.setAttribute('aria-labelledby',title.id);
 q.options.forEach((option,i)=>{const button=matchButton(l(option.label),'answer','match-option');button.dataset.answer=i;button.tabIndex=state.answers[state.index]===i||state.answers[state.index]===null&&i===0?0:-1;button.setAttribute('role','radio');button.setAttribute('aria-checked',String(state.answers[state.index]===i));button.append(node('span',String.fromCharCode(65+i),'match-option-letter'));group.append(button);});
 const controls=node('div',undefined,'match-question-controls'),previous=matchButton(m('previous'),'previous'),next=matchButton(m(state.index===15?'finish':'next'),'next','match-primary');controls.append(previous,next);body.replaceChildren(title,group,controls);updateHeroMatchSelection(screen,state);
}
export function updateHeroMatchSelection(screen,state){
 for(const option of screen.querySelectorAll('[data-answer]')){const selected=Number(option.dataset.answer)===state.answers[state.index];option.setAttribute('aria-checked',String(selected));option.tabIndex=selected||state.answers[state.index]===null&&option.dataset.answer==='0'?0:-1;}
 screen.querySelector('[data-match-action=previous]').disabled=state.index===0;
 screen.querySelector('[data-match-action=next]').disabled=state.answers[state.index]===null;
 const count=state.answers.filter(a=>a!==null).length;screen.querySelector('progress').value=count;screen.querySelector('.match-progress-track span').style.transform=`scaleX(${count/16})`;
}
