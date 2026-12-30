import {renderPlayerSearch} from './playerSearchView.js';
import {decorateMainNavigation} from './mainNavigationAppearance.js';
export function createMainMenuView(){
 const meta=document.querySelector('#meta-page'),player=document.querySelector('#player-search-page');
 renderPlayerSearch(player);
 return {render(route,origin='#/tiers',mobile=true){
  const match=document.querySelector('#hero-match-page');if(match)match.hidden=route.page!=='find-hero';
  if(meta)meta.hidden=route.page!=='meta'||!mobile;if(player)player.hidden=!['player-search','player'].includes(route.page);
  const page=route.page==='detail'?'list':route.page==='player'?'player-search':route.page==='meta'?'dashboard':route.page;
  for(const link of document.querySelectorAll('[data-main-menu]')){
   if(link.dataset.mainMenu===page)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  for(const link of document.querySelectorAll('.site-header .desktop-header-link')){
   const target=link.getAttribute('href')==='#/find-your-hero'?'find-hero':link.getAttribute('href')==='#/dashboard'?'dashboard':link.getAttribute('href')==='#/player-search'?'player-search':'list';
   if(target===page)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  decorateMainNavigation();
 }};
}
