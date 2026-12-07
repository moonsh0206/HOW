const paths={dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',list:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-3a8 8 0 0 1 16 0v3',search:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15 M16 16l5 5',match:'M12 2l3.2 6.8L22 12l-6.8 3.2L12 22l-3.2-6.8L2 12l6.8-3.2z'};
// Idempotent decoration: data-i18n may replace a link's text on language changes,
// but ordinary model updates never recreate the navigation or its label nodes.
export function decorateMainNavigation(doc=document){
 for(const link of doc.querySelectorAll('.site-header .desktop-header-link,.main-menu>[data-main-menu]')){
  if(link.querySelector('.main-menu-label'))continue;
  const href=link.getAttribute('href'),key=href==='#/dashboard'?'dashboard':href==='#/player-search'?'search':href==='#/find-your-hero'?'match':'list',label=doc.createElement('span');label.className='main-menu-label';label.textContent=link.textContent.trim();
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg'),path=doc.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','main-menu-icon');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');path.setAttribute('d',paths[key]);svg.append(path);link.replaceChildren(svg,label);
 }
}
