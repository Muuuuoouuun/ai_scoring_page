'use client';

import {useEffect} from 'react';

// Previously the model table was served at /ranking, including its fragment links.
export default function LegacyRankingFragment(){
  useEffect(()=>{
    function openModelTable(){
      const url=new URL(window.location.href);
      if(!url.hash.startsWith('#model-') && url.hash!=='#rank-method' && url.hash!=='#rank-table')return;
      url.searchParams.set('view','overall');
      window.location.replace(url.href);
    }
    openModelTable();
    window.addEventListener('hashchange',openModelTable);
    return ()=>window.removeEventListener('hashchange',openModelTable);
  },[]);
  return null;
}
