'use client';

import {useEffect,useRef,type MouseEvent,type ReactNode} from 'react';

const returnLinkKey='aisComparisonReturnLink';

function rememberLink(event:MouseEvent<HTMLElement>,link:HTMLElement=event.currentTarget){
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const href=link.getAttribute('href');
  if(href&&href!==window.location.hash){
    window.history.replaceState({...window.history.state,[returnLinkKey]:href},'');
  }
}

const startLinks='a.comparison-start-action, .comparison-start-topics a';

export function ComparisonStartingPairs({children}:{children:ReactNode}){
  const section=useRef<HTMLElement>(null);
  useEffect(()=>{
    function restoreLink(){
      const state=window.history.state;
      const href=state?.[returnLinkKey];
      if(!href)return;
      const link=Array.from(section.current?.querySelectorAll<HTMLAnchorElement>(startLinks)??[])
        .find(anchor=>anchor.getAttribute('href')===href);
      if(!link)return;
      const nextState={...state};
      delete nextState[returnLinkKey];
      window.history.replaceState(nextState,'');
      // Browsers with a cached document may already have restored the reader's focus.
      if(document.activeElement===document.body)link.focus({preventScroll:true});
    }
    const entry=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
    if(entry?.type==='back_forward')restoreLink();
    const onShow=(event:PageTransitionEvent)=>{if(event.persisted)restoreLink();};
    window.addEventListener('pageshow',onShow);
    return ()=>window.removeEventListener('pageshow',onShow);
  },[]);
  return <section ref={section} aria-label="업무별 비교 조합" className="comparison-start comparison-start-grid"
    onClick={event=>{
      const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>(startLinks):null;
      if(link)rememberLink(event,link);
    }}>{children}</section>;
}

export default function ComparisonSectionLinks(){
  const nav=useRef<HTMLElement>(null);
  useEffect(()=>{
    let frame=0;
    function restoreFocus(event:HashChangeEvent){
      cancelAnimationFrame(frame);
      const returnTo=window.history.state?.[returnLinkKey];
      if(!returnTo||new URL(event.oldURL).hash!==returnTo)return;
      const link=Array.from(nav.current?.querySelectorAll('a')??[]).find(anchor=>anchor.hash===returnTo);
      if(!link)return;
      // Wait for the browser and router to restore the fragment's scroll position.
      frame=requestAnimationFrame(()=>{
        if(window.location.href!==event.newURL)return;
        link.focus();
      });
    }
    window.addEventListener('hashchange',restoreFocus);
    return ()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange',restoreFocus);
    };
  },[]);
  return <nav ref={nav} className="comparison-section-links" aria-label="비교 자료 바로가기">
    <a href="#comparison-details-title" onClick={rememberLink}>기능 근거<span aria-hidden="true">↓</span></a>
    <a href="#comparison-reviews-title" onClick={rememberLink}>추천 글<span aria-hidden="true">↓</span></a>
  </nav>;
}
