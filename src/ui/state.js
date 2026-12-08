import {node} from '../views/dom.js';
// Pure decoration: never contains invented values and never owns a loading timer.
export function skeleton({cards=3,compact=false}={}){const root=node('div',undefined,'ui-skeleton-grid'+(compact?' is-compact':''));root.setAttribute('aria-hidden','true');for(let i=0;i<cards;i++){const card=node('div',undefined,'ui-skeleton-card');for(let j=0;j<3;j++)card.append(node('span'));root.append(card);}return root;}
