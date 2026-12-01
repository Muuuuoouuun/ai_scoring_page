import Link from './Link';
import {ArrowRight} from './Icons';
import {storeRankings,type StoreView} from '@/lib/app-store-ranking';

export default function StoreLeaderLink({view}:{view:StoreView}) {
  const leaders=storeRankings[view].filter(entry=>entry.rank===1);
  const first=leaders[0]?.item;
  if(!first)return null;

  const byRating=view==='ratings';
  const target=leaders.length===1?'service-'+first.toolId:'service-report-heading';
  return <Link className="rank-other-leader" href={'/ranking?view='+view+'#'+target}>
    <span className="rank-other-result">
      <span>{byRating?'별점':'평가 수'} {leaders.length>1?'공동 ':''}1위</span>
      <strong>{leaders.map(({item})=>item.name).join(' · ')}</strong>
      <b>{byRating?first.averageRating.toFixed(2)+'점':first.ratingCount.toLocaleString('ko-KR')+'건'}</b>
    </span>
    <span className="rank-other-action">순위 보기 <ArrowRight size={15} aria-hidden="true"/></span>
  </Link>;
}
