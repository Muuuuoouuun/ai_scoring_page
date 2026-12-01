import Link from './Link';
import {ArrowRight} from './Icons';
import {storeRankings,type StoreView} from '@/lib/app-store-ranking';

export default function StoreLeaderLink({view,onPodium=false}:{view:StoreView;onPodium?:boolean}) {
  const leaders=storeRankings[view].filter(entry=>entry.rank===1);
  const first=leaders[0]?.item;
  if(!first)return null;

  const byRating=view==='ratings';
  const tied=leaders.length>1;
  const target=tied?'service-report-heading':'service-'+first.toolId;
  const names=leaders.map(({item})=>item.name).join(' · ');
  const score=byRating?first.averageRating.toFixed(2)+'점':first.ratingCount.toLocaleString('ko-KR')+'건';
  const metric=byRating?'별점':'평가 수';
  const action=onPodium?metric+'순 보기':'순위 보기';
  const highest=(tied?'공동 ':'')+(byRating?'최고 별점':'최다 평가');
  return <Link className={'rank-other-leader'+(onPodium?' rank-metric-pivot':'')} href={'/ranking?view='+view+'#'+target}
    aria-label={onPodium?`${highest} ${score} · ${names}, 대화형 앱 ${storeRankings[view].length}종 중 ${byRating?'평균 별점':'평가 수'} ${tied?'공동 ':''}1위. ${action}`:undefined}>
    <span className="rank-other-result">
      {onPodium ? <><span>{highest}</span><b>{score}</b><strong className="rank-other-owner">{names}</strong></> :
        <><span>{metric} {tied?'공동 ':''}1위</span><strong>{names}</strong><b>{score}</b></>}
    </span>
    <span className="rank-other-action">{action} <ArrowRight size={15} aria-hidden="true"/></span>
  </Link>;
}
