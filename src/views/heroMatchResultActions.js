import {uiIcon} from '../ui/icon.js';
﻿import {node,m,matchButton} from './heroMatchCommon.js';
import {getLanguage} from '../i18n/i18n.js';
export function officialOverwatchURL(language=getLanguage()){
 return language==='ko'?'https://overwatch.nexon.com/':'https://overwatch.blizzard.com/'+(language==='ja'?'ja-jp/':'en-us/');
}
export function officialOverwatchLink(){
 const link=node('a',undefined,'match-button match-primary match-play-official'),icon=uiIcon('external',{className:'match-external-icon'});icon.setAttribute('aria-hidden','true');link.append(icon,node('span',m('playOverwatch')));link.href=officialOverwatchURL();link.target='_blank';link.rel='noopener noreferrer';return link;
}
export function resultShareButton({top=false}={}){
 const button=matchButton(m(top?'shareAction':'share'),'share','ui-button--secondary ui-button--share'),icon=uiIcon('share',{className:'match-share-icon'});icon.setAttribute('aria-hidden','true');button.prepend(icon);return button;
}
export function shareFeedback({top=false}={}){
 const region=top?'top':'bottom',box=node('div',undefined,'match-share-feedback'),status=node('p');status.id=top?'match-share-top-status':'match-share-status';status.dataset.matchShareStatus=region;status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
 const fallback=node('div',undefined,'match-share-fallback');fallback.dataset.matchShareFallback=region;fallback.hidden=true;fallback.append(matchButton(m('copy'),'copy'),matchButton(m('download'),'download'));
 const url=node('input');url.id=top?'match-share-top-url':'match-share-url';url.dataset.matchShareUrl=region;url.type='url';url.readOnly=true;url.hidden=true;url.setAttribute('aria-label',m('copy'));box.append(status);if(top)box.append(fallback);box.append(url);return box;
}

export function resultActionButton(text,action){const button=matchButton(text,action,action==='quiz-home'?'ui-button--ghost':'ui-button--secondary');button.prepend(uiIcon(action==='quiz-home'?'home':'restart'));return button;}
