import Link from './Link';
import { ArrowRight, ArrowUpRight } from './Icons';
import { storeCheckedAt, storeRanking, storeSourceUrl } from '@/lib/app-store-ranking';
import './podium.css';

export default function ServicePodium({ full = false }: { full?: boolean }) {
  const featured = storeRanking.slice(0, 3);
  const leader = featured[0];
  if (!leader) return null;

  const sharedLastPlace = storeRanking.slice(featured.length).filter(entry => entry.rank === featured[featured.length - 1].rank);
  const rankingPath = full ? '' : '/ranking';
  return (
    <section className="rank-chart rank-service-podium" aria-label="AI 서비스 평가 수 순위">
      <header className="rank-chart-head">
        <h2>
          {full ? '평가 수 상위 서비스' : <>
            <span className="rank-default-heading">AI 서비스 순위</span>
            <Link className="rank-compact-winner" href={'/ranking#service-' + leader.item.toolId}>
              <img src={leader.item.artwork} width="36" height="36" alt=""/>
              <span><small>AI 서비스 {leader.tied && '공동 '}{leader.rank}위</small><strong>{leader.item.name}</strong></span>
            </Link>
          </>}
        </h2>
        {!full && <Link className="rank-chart-more" href="/ranking">전체 랭킹 <ArrowRight size={14} aria-hidden="true"/></Link>}
      </header>

      <p className="rank-service-basis">한국 App Store 대화형 앱 {storeRanking.length}종의 <strong>누적 평가 수</strong></p>
      <ol className="rank-stage rank-stage-three">
        {featured.map(({ item, rank, tied }, index) => {
          const count = item.ratingCount.toLocaleString('ko-KR');
          const place = (tied ? '공동 ' : '') + rank + '위';
          return (
            <li className={'rank-stand place-' + rank} data-slot={index + 1} key={item.toolId}>
              <Link className="rank-entry" href={rankingPath + '#service-' + item.toolId}
                aria-label={place + ' ' + item.name + ', 평가 ' + count + '건. 집계 보기'}>
                <span className="rank-app">
                  <span className="rank-mark rank-service-mark">
                    <img src={item.artwork} width="106" height="106" alt="" decoding="async"/>
                  </span>
                  <strong>{item.name}</strong>
                  <span className="rank-model-meta">
                    <span>{item.vendor}</span><i aria-hidden="true"/><b>{count}<small>건</small></b>
                  </span>
                </span>
                <span className="rank-plinth" aria-hidden="true">
                  <span className="rank-ordinal">{tied && <small>공동</small>}{rank}<small>위</small></span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      {sharedLastPlace.length > 0 && <p className="rank-service-basis rank-service-ties">
        {sharedLastPlace.map(({ item }, index) => <span key={item.toolId}>{index > 0 && ', '}
          <Link href={rankingPath + '#service-' + item.toolId}>{item.name}</Link>
        </span>)}도 평가 {sharedLastPlace[0].item.ratingCount.toLocaleString('ko-KR')}건으로 공동 {sharedLastPlace[0].rank}위입니다.
      </p>}
      <footer className="rank-chart-foot rank-podium-sources">
        <span className="rank-store-source">
          <a href={storeSourceUrl}>Apple 집계 원문 <ArrowUpRight size={12} aria-hidden="true"/></a>
          <time dateTime={storeCheckedAt}>{storeCheckedAt.replaceAll('-', '. ')} 기준</time>
        </span>
        {!full && <Link className="rank-model-link" href="/ranking?view=overall">모델 성능 순위 <ArrowRight size={13} aria-hidden="true"/></Link>}
      </footer>
    </section>
  );
}
