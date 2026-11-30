'use client';

import {useEffect, useState, type FormEvent} from 'react';
import type {ModelMetric} from '@/lib/model-rankings';
import {Check} from './Icons';

export default function RankMeasureToggle({metric, initiallyExpanded}: {metric:ModelMetric; initiallyExpanded:boolean}) {
  const [expanded, setExpanded] = useState(initiallyExpanded);

  useEffect(() => {
    function readLocation() {
      setExpanded(new URL(location.href).searchParams.get('measures') === '1');
    }
    window.addEventListener('popstate', readLocation);
    window.addEventListener('pageshow', readLocation);
    return () => {
      window.removeEventListener('popstate', readLocation);
      window.removeEventListener('pageshow', readLocation);
    };
  }, []);

  function toggle(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = new URL(location.href);
    if (expanded) url.searchParams.delete('measures');
    else url.searchParams.set('measures', '1');
    history.replaceState(history.state, '', url);
    setExpanded(!expanded);
  }

  return <form className="rank-measures-toggle" action="/ranking#rank-table" method="get" onSubmit={toggle}>
    <input type="hidden" name="view" value={metric}/>
    {!expanded && <input type="hidden" name="measures" value="1"/>}
    <button type="submit" aria-controls="model-results-table" aria-expanded={expanded}>
      <span className="rank-measure-check" aria-hidden="true">{expanded && <Check size={13}/>}</span>
      {metric === 'overall' ? 'AA 원점수·선호도' : '선호도·벤치마크 수'} {expanded ? '접기' : '보기'}
    </button>
  </form>;
}
