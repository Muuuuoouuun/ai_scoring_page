import type { ReactNode } from 'react';
import Link from './Link';
import { ArrowRight, ArrowUpRight } from './Icons';
import { modelFamilies, modelRankings, modelScore, type ModelMetric } from '@/lib/model-rankings';
import './podium.css';
import './model-performance.css';

function chartDifference(metric: ModelMetric, score: number, leader: number, first: boolean) {
  if (metric === 'overall') {
    if (first) return '1위 기준';
    if (score === leader) return '1위와 같은 점수';
    const gap = Number((leader - score).toFixed(1));
    return gap === 0 ? '1위와 0.1점 미만 차' : `1위와 ${gap}점 차`;
  }
  const difference = Number(score.toFixed(1)) - 100;
  if (difference === 0) return '모델 평균과 같음';
  return `평균 대비 ${difference > 0 ? '+' : '−'}${Number(Math.abs(difference).toFixed(1))}`;
}

function ModelPerformanceChart({ metric }: { metric: ModelMetric }) {
  const snapshot = modelRankings[metric];
  const overall = metric === 'overall';
  const title = (overall ? snapshot.shortName : snapshot.shortName + ' 지수') + ' 비교';
  // Coding and writing share the same average-based index and the same axis.
  const axisMax = overall ? 100 : Math.ceil(Math.max(100,
    ...modelRankings.coding.results.map(model => model.score),
    ...modelRankings.writing.results.map(model => model.score)
  ) / 50) * 50;
  const ticks = Array.from({ length: axisMax / 50 + 1 }, (_, i) => i * 50);
  const baseline = 100 / axisMax * 100 + '%';

  return (
    <section className="model-performance" aria-labelledby="model-performance-heading">
      <header className="model-performance-head">
        <h2 id="model-performance-heading">{title}</h2>
        <p><i aria-hidden="true"/>{overall ? '1위 모델 = 100점' : '모델 평균 = 100'}</p>
      </header>
      <p className="model-performance-guide" id="model-performance-guide">모델명을 선택해 표의 상세 지표를 보세요.</p>
      <ol className="model-performance-list" aria-label="상위 세 모델" aria-describedby="model-performance-guide">
        {snapshot.results.slice(0, 3).map((model, index) => {
          const family = modelFamilies[model.family];
          const score = modelScore(model.score, metric);
          const difference = chartDifference(metric, model.score, snapshot.results[0].score, index === 0);
          const averageStop = model.score > 100 ? 100 / model.score * 100 : 100;
          return (
            <li key={model.id}>
              <a className="model-performance-row" href={'#model-' + model.id}
                aria-label={`${index + 1}위 ${model.name} (${family.vendor}), ${overall ? score + '점' : '지수 ' + score}, ${difference}. 표에서 상세 지표 보기`}>
                <span className="model-performance-name" data-wordmark={family.wordmark||undefined}>
                  <span className="model-performance-position">{index + 1}<small>위</small></span>
                  <img width={family.wordmark?67:24} height={family.wordmark?30:24} src={family.mark} alt=""/>
                  <span className="model-performance-values">
                    <span className="model-performance-title">
                      <strong>{model.name}</strong>
                      <strong className="model-performance-score">{score}{overall && <small>점</small>}</strong>
                    </span>
                    <span className="model-performance-meta">
                      <span>{family.vendor}</span><span>{difference}</span>
                    </span>
                  </span>
                </span>
                <span className="model-performance-track" aria-hidden="true">
                  <span className="model-performance-bar" data-below-average={!overall && Number(score) < 100 || undefined} style={{
                    width: model.score / axisMax * 100 + '%',
                    background: overall ? undefined : `linear-gradient(to right, #bdcdee ${averageStop}%, #275be6 0)`
                  }}/>
                  <i style={{insetInlineEnd: 'calc(100% - ' + baseline + ')'}}/>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      <div className="model-performance-axis" aria-hidden="true">
        {ticks.map(tick => <span key={tick} style={{insetInlineStart: tick / axisMax * 100 + '%'}}>{tick}</span>)}
      </div>
      <footer className="model-performance-foot">
        <a href={snapshot.sourceUrl} aria-label={snapshot.source + ' ' + snapshot.name + ' 원문'}>{snapshot.source} 원문 <ArrowUpRight size={13} aria-hidden="true"/></a>
        <time dateTime={snapshot.date}>{snapshot.date.replaceAll('-', '. ')} 기준</time>
      </footer>
    </section>
  );
}

export default function LandingPodium({ full = false, metric = 'overall', controls }: { full?: boolean; metric?: ModelMetric; controls?: ReactNode }) {
  if (full) return <ModelPerformanceChart metric={metric}/>;
  const snapshot = modelRankings[metric];
  const rankingUrl = '/ranking?view=' + metric;
  const leader = snapshot.results[0];
  const leaderFamily = modelFamilies[leader.family];
  return (
    <section className="rank-chart" aria-label={snapshot.name + ' 상위 세 모델'}>
      <header className="rank-chart-head">
        <h2>
          <span className="rank-default-heading">모델 성능 순위</span>
          <Link className="rank-compact-winner" href={rankingUrl + '#model-' + leader.id}
            aria-label={`${snapshot.shortName} 1위 ${leader.name} (${leaderFamily.vendor}) 평가 근거 보기`}>
            <img src={leaderFamily.mark} width="36" height="36" alt=""/>
            <span><small>{snapshot.shortName} 1위</small><strong>{leader.name}</strong></span>
          </Link>
        </h2>
        <Link className="rank-chart-more" href={rankingUrl}>전체 랭킹 <ArrowRight size={14} aria-hidden="true"/></Link>
      </header>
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
          const href = rankingUrl + '#model-' + model.id;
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
