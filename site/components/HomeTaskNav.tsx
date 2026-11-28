'use client';

import {useEffect,useRef,type ReactNode} from 'react';

const returnKey='aisHomeTaskLink';

export default function HomeTaskNav({children}:{children:ReactNode}){
  const nav=useRef<HTMLElement>(null);
  useEffect(()=>{
    function resume(){
      const state=history.state;
      const href=state?.[returnKey];
      if(!href)return;
      const {activation}=(window as Window & {navigation?:{activation:NavigationActivation|null}}).navigation??{};
      // A Forward traversal can restore the same home entry after skipping the search page.
      if(!activation?.from||activation.from.index<=activation.entry.index||
        activation.from.url!==new URL(href,location.href).href)return;
      const nextState={...state};
      delete nextState[returnKey];
      history.replaceState(nextState,'');
      if(document.activeElement!==document.body)return;
      const links=nav.current?.querySelectorAll<HTMLAnchorElement>('a');
      Array.from(links??[]).find(link=>link.getAttribute('href')===href)?.focus({preventScroll:true});
    }
    const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
    if(navigation?.type==='back_forward')resume();
    function onShow(event:PageTransitionEvent){if(event.persisted)resume();}
    window.addEventListener('pageshow',onShow);
    return ()=>window.removeEventListener('pageshow',onShow);
  },[]);
  return <nav ref={nav} className="paper-task-links" aria-label="기능으로 도구 찾기" onClick={event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const href=event.target instanceof Element?event.target.closest('a')?.getAttribute('href'):null;
    if(href)history.replaceState({...history.state,[returnKey]:href},'');
  }}>{children}</nav>;
}
