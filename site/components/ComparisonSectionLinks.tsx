'use client';

import {useEffect,useRef,type MouseEvent} from 'react';

const returnLinkKey='aisComparisonReturnLink';

function rememberLink(event:MouseEvent<HTMLAnchorElement>){
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  const hash=event.currentTarget.hash;
  if(hash!==window.location.hash){
    window.history.replaceState({...window.history.state,[returnLinkKey]:hash},'');
  }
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
