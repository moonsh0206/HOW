// HOW's small vector coin symbol. The price still names its currency in text.
// This module can be replaced with a licensed official asset independently.
export function shopCurrencyIcon(doc=document){
 const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','shop-currency-icon');
 svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 const outline=doc.createElementNS(svg.namespaceURI,'path');outline.setAttribute('d','M12 2.5 20.2 7.25v9.5L12 21.5l-8.2-4.75v-9.5Z');outline.setAttribute('fill','currentColor');outline.setAttribute('fill-opacity','.15');outline.setAttribute('stroke','currentColor');outline.setAttribute('stroke-width','1.7');
 const mark=doc.createElementNS(svg.namespaceURI,'path');mark.setAttribute('d','m15.5 8.5-3.5-2-4.8 2.75v5.5L12 17.5l3.5-2M10 10l3-1.7M10 14l3 1.7');mark.setAttribute('fill','none');mark.setAttribute('stroke','currentColor');mark.setAttribute('stroke-width','1.7');mark.setAttribute('stroke-linecap','round');
 svg.append(outline,mark);return svg;
}
