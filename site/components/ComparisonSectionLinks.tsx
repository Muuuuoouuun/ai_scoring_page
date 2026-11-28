'use client';

import {useEffect,useRef,type MouseEvent,type ReactNode} from 'react';
import {enableComparisonProductReturn} from '@/lib/search-comparison-return';

const returnLinkKey='aisComparisonReturnLink';

function rememberLink(event:MouseEvent<HTMLElement>,link:HTMLElement=event.currentTarget,criterion?:string){
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const href=link.getAttribute('href');
  if(href&&href!==window.location.hash){
    window.history.replaceState({...window.history.state,[returnLinkKey]:criterion?{href,criterion}:href},'');
  }
}

export function ComparisonSourceLink({toolId,children}:{toolId:string;children:ReactNode}){
  return <a className="text-link comparison-source-jump" href={'#comparison-sources-'+toolId}
    onClick={event=>{
      const link=event.currentTarget;
      rememberLink(event,link,link.closest<HTMLElement>('[data-criterion]')?.dataset.criterion);
    }}>{children}</a>;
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
    const comparison=nav.current?.closest<HTMLElement>('.tool-comparison');
    const stopProductReturn=comparison&&enableComparisonProductReturn(comparison);
    let frame=0;
    function restoreFocus(event:HashChangeEvent){
      cancelAnimationFrame(frame);
      if(window.location.href!==event.newURL)return;
      // Chromium can keep the restored origin focused on a subsequent Forward.
      const active=nav.current?.ownerDocument.activeElement?.closest<HTMLAnchorElement>('a.comparison-source-jump');
      if(active?.href===event.newURL){
        active.ownerDocument.querySelector<HTMLElement>(':target')?.focus({preventScroll:true});
        return;
      }
      const origin=window.history.state?.[returnLinkKey];
      const returnTo=typeof origin==='string'?origin:origin?.href;
      if(!returnTo||new URL(event.oldURL).hash!==returnTo)return;
      const criterion=origin?.criterion;
      const links=criterion
        ?nav.current?.closest('.comparison-basics')?.querySelectorAll<HTMLAnchorElement>('a.comparison-source-jump')
        :nav.current?.querySelectorAll('a');
      const link=Array.from(links??[]).find(anchor=>
        anchor.hash===returnTo&&(!criterion||
          (anchor.getClientRects().length>0&&anchor.closest<HTMLElement>('[data-criterion]')?.dataset.criterion===criterion)));
      if(!link)return;
      // Wait for the browser and router to restore the fragment's scroll position.
      frame=requestAnimationFrame(()=>{
        if(window.location.href!==event.newURL)return;
        link.focus({preventScroll:Boolean(criterion)});
      });
    }
    window.addEventListener('hashchange',restoreFocus);
    return ()=>{
      stopProductReturn?.();
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange',restoreFocus);
    };
  },[]);
  return <nav ref={nav} className="comparison-section-links" aria-label="비교 자료 바로가기">
    <a href="#comparison-details-title" onClick={rememberLink}>기능 근거<span aria-hidden="true">↓</span></a>
    <a href="#comparison-reviews-title" onClick={rememberLink}>추천 글<span aria-hidden="true">↓</span></a>
  </nav>;
}
