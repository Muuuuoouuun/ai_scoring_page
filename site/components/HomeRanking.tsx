'use client';

import {useState} from 'react';
import LandingPodium from './LandingPodium';
import {type ModelMetric, modelRankings} from '@/lib/model-rankings';

const criteria: {id: ModelMetric; label: string}[] = [
  {id: 'overall', label: '지능 지수'}, {id: 'coding', label: '코딩'}, {id: 'writing', label: '글쓰기·대화'},
];

export default function HomeRanking() {
  const [metric, setMetric] = useState<ModelMetric>('overall');
  return <div className="paper-rank-preview">
    <LandingPodium metric={metric} controls={
      <div className="paper-rank-filter" role="group" aria-label="모델 랭킹 기준">
        {criteria.map(({id,label}) => <button key={id} type="button"
          aria-pressed={id===metric} onClick={() => setMetric(id)}>{label}</button>)}
      </div>
    }/>
    <p className="sr-only" role="status">{modelRankings[metric].name} 1위 {modelRankings[metric].results[0].name}</p>
  </div>;
}
