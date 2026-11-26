import type { ReactNode } from 'react';
import Link from './Link';
import { ArrowRight, ArrowUpRight } from './Icons';
import { modelFamilies, modelRankings, modelScore, type ModelMetric } from '@/lib/model-rankings';
import './podium.css';

export default function LandingPodium({ full = false, metric = 'overall', controls }: { full?: boolean; metric?: ModelMetric; controls?: ReactNode }) {
  const snapshot = modelRankings[metric];
  const rankingUrl = metric === 'overall' ? '/ranking' : '/ranking?view=' + metric;
  const leader = snapshot.results[0];
  const leaderFamily = modelFamilies[leader.family];
  return (
    <section className="rank-chart" aria-label={snapshot.name + ' 상위 세 모델'}>
      {!full && <header className="rank-chart-head">
        <h2>
          <span className="rank-default-heading">모델 성능 순위</span>
          <Link className="rank-compact-winner" href={rankingUrl + '#model-' + leader.id}
            aria-label={`${snapshot.shortName} 1위 ${leader.name} (${leaderFamily.vendor}) 평가 근거 보기`}>
            <img src={leaderFamily.mark} width="36" height="36" alt=""/>
            <span><small>{snapshot.shortName} 1위</small><strong>{leader.name}</strong></span>
          </Link>
        </h2>
        <Link className="rank-chart-more" href={rankingUrl}>전체 랭킹 <ArrowRight size={14} aria-hidden="true"/></Link>
      </header>}
      <div className="rank-criterion">
        {controls}
        <p className="rank-basis">{metric === 'overall' ? '지능 지수 1위를 100점으로 환산' : '모델 평균을 100점으로 환산'}</p>
      </div>
      <ol className="rank-stage rank-stage-three" key={metric}>
        {snapshot.results.slice(0, 3).map((model, index) => {
          const rank = index + 1;
          // Keep a numbered family such as “Gemini 4” together on narrow podium steps.
          const [familyName, ...variant] = model.name.split(/ (?=[A-Za-z])/);
          const score = modelScore(model.score, metric);
          const scoreText = metric === 'overall' ? score + '점' : '지수 ' + score;
          const href = (full ? '' : rankingUrl) + '#model-' + model.id;
          return (
            <li className={'rank-stand place-' + rank} key={model.id}>
              <Link href={href} className="rank-entry" aria-label={`${rank}위 ${model.name} (${modelFamilies[model.family].vendor}), ${scoreText}. 평가 근거 보기`}>
                <span className="rank-app">
                  <span className="rank-mark" data-family={model.family}>
                    <img src={modelFamilies[model.family].mark} width="106" height="106" alt={modelFamilies[model.family].vendor + ' 로고'} decoding="async"/>
                  </span>
                  <strong><span>{familyName}</span>{' '}<span>{variant.join(' ')}</span></strong>
                  <span className="rank-model-meta">
                    <span>{modelFamilies[model.family].vendor}</span><i aria-hidden="true"/><b>{metric !== 'overall' && <small className="rank-index-word">지수 </small>}{score}{metric === 'overall' && <small>점</small>}</b>
                  </span>
                </span>
                <span className="rank-plinth" aria-hidden="true">
                  <span className="rank-ordinal">{rank}<small>위</small></span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <footer className="rank-chart-foot">
        <span>출처 <a href={snapshot.sourceUrl} aria-label={snapshot.source + ' ' + snapshot.name + ' 원문'}>{snapshot.source} <ArrowUpRight size={12} aria-hidden="true"/></a></span>
        <time dateTime={snapshot.date}>{snapshot.date.replaceAll('-', '. ')} 기준</time>
      </footer>
    </section>
  );
}
