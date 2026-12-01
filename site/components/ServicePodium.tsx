import Link from './Link';
import StoreLeaderLink from './StoreLeaderLink';
import InPageJump from './InPageJump';
import { ArrowRight, ArrowUpRight, ChevronRight } from './Icons';
import { storeCheckedAt, storeRankings, storeSourceUrl, type StoreView } from '@/lib/app-store-ranking';
import './podium.css';

function appArtwork(src:string,size:number) {
  return <img src={src} width={size} height={size} alt="" decoding="async"/>;
}

export default function ServicePodium({ full = false, view = 'apps' }: { full?: boolean; view?: StoreView }) {
  const ranking = storeRankings[view];
  const byRating = view === 'ratings';
  const unit = byRating ? '점' : '건';
  const value = (item: typeof ranking[number]['item']) => byRating ? item.averageRating.toFixed(2) : item.ratingCount.toLocaleString('ko-KR');
  const featured = ranking.slice(0, 3);
  if (!featured.length) return null;

  const sharedLastPlace = ranking.slice(featured.length).filter(entry => entry.rank === featured[featured.length - 1].rank);
  const next = full ? ranking[featured.length + sharedLastPlace.length] : undefined;
  const rankingPath = full ? '' : byRating ? '/ranking?view=ratings' : '/ranking';
  const Caption = full ? 'h2' : 'strong';
  return (
    <section className="rank-chart rank-service-podium" aria-label={byRating ? 'AI 서비스 별점 순위' : 'AI 서비스 평가 수 순위'}>
      {!full &&
        <nav className="rank-chart-head rank-home-navigation" aria-label="AI 랭킹 바로가기">
          <h2><Link className="rank-chart-more" href="/ranking">서비스 랭킹 <ArrowRight size={15} aria-hidden="true"/></Link></h2>
          <Link className="rank-model-link" href="/ranking?view=overall">모델 랭킹 <ArrowRight size={14} aria-hidden="true"/></Link>
        </nav>}

      <div className="rank-service-basis rank-service-order">
        <div className="rank-order-caption">
          <Caption>{byRating ? '별점 높은 순' : '평가 수 많은 순'}</Caption>
          <span>대화형 앱 {ranking.length}종</span>
        </div>
        {!full && <Link className="rank-basis-sort" href={byRating?'/ranking':'/ranking?view=ratings'}
          aria-label={byRating?'앱 평가 수 순위 보기':'앱 별점 순위 보기'}>{byRating?'평가 수순':'별점순'}</Link>}
        <span className="rank-store-source">
          <a href={storeSourceUrl}>
            <span>한국 앱스토어 원문 <ArrowUpRight size={12} aria-hidden="true"/></span>
            <time dateTime={storeCheckedAt}>{storeCheckedAt.replaceAll('-', '. ')} 기준</time>
          </a>
        </span>
      </div>
      <ol className="rank-stage rank-stage-three">
        {featured.map(({ item, rank, tied }, index) => {
          const score = value(item);
          const place = (tied ? '공동 ' : '') + rank + '위';
          const label = place + ' ' + item.name + (byRating ? ', 별점 ' : ', 평가 ') + score + unit + '. 집계 보기';
          const target = `#service-${item.toolId}` as const;
          const content = <>
            <span className="rank-app">
              <span className="rank-mark rank-service-mark">
                {appArtwork(item.artwork,106)}
              </span>
              <span className="rank-service-reading">
                <strong>{item.name}</strong>
                <span className="rank-model-meta"><b>{score}<small>{unit}</small></b></span>
              </span>
            </span>
            <span className="rank-plinth" aria-hidden="true">
              <span className="rank-ordinal">
                {rank === 1 && <small className="rank-winning-metric">{byRating ? '별점' : '평가 수'}</small>}
                <span>{tied && <small>공동 </small>}{rank}<small>위</small></span>
              </span>
            </span>
          </>;
          return <li className={'rank-stand place-' + rank} data-slot={index + 1} key={item.toolId}>
            {full
              ? <InPageJump className="rank-entry" href={target} aria-label={label}>{content}</InPageJump>
              : <Link className="rank-entry" href={rankingPath + target} aria-label={label}>{content}</Link>}
          </li>;
        })}
      </ol>
      {sharedLastPlace.length > 0 && <p className="rank-service-basis rank-service-ties">
        {sharedLastPlace.map(({ item }, index) => <span key={item.toolId}>{index > 0 && ', '}
          {full ? <InPageJump href={`#service-${item.toolId}`}>{item.name}</InPageJump>
            : <Link href={rankingPath + '#service-' + item.toolId}>{item.name}</Link>}
        </span>)}도 {value(sharedLastPlace[0].item)}{unit}으로 공동 {sharedLastPlace[0].rank}위입니다.
      </p>}
      {next && <InPageJump className="rank-next-service" href={`#service-${next.item.toolId}`}
        aria-label={`${byRating?'별점':'평가 수'} ${next.tied?'공동 ':''}${next.rank}위 ${next.item.name}, ${value(next.item)}${unit}. 평가표에서 보기`}>
        <span className="rank-next-identity">
          <small>{next.tied?'공동 ':''}{next.rank}위</small>
          {appArtwork(next.item.artwork,24)}
          <strong>{next.item.name}</strong>
        </span>
        <span className="rank-next-value"><b>{value(next.item)}{unit}</b><ChevronRight size={14} aria-hidden="true"/></span>
      </InPageJump>}
      {!full&&<StoreLeaderLink view={byRating?'apps':'ratings'} onPodium/>}
    </section>
  );
}
