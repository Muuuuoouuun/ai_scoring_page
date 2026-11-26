import Link from './Link';
import {ArrowRight,ArrowUpRight} from './Icons';
import readings from '@/data/comparison-review-reading.json';
import type {Tool} from '@/lib/catalog';
import {readCommunityPosts, type Post} from '@/lib/community-posts';
import {dateLabel} from '@/lib/content';

const readingLabels:Record<string,string>={'field-test':'외부 실측 리포트','case-study':'외부 도입 사례'};

function SelectedReview({post}:{post:Post}){
  const excerpt=post.body.replace(/\s+/g,' ').trim();
  return <>
    <h4><Link href={'/community/'+post.id}>{post.title}<ArrowRight size={16} aria-hidden="true"/></Link></h4>
    <p className="comparison-review-excerpt">{excerpt.length>120?excerpt.slice(0,120)+'…':excerpt}</p>
    <p className="comparison-review-byline">
      <strong>{post.author}</strong>
      <time dateTime={post.created_at}>{dateLabel(post.created_at)} 작성</time>
      {post.helpful>0&&<span>도움 됐어요 {post.helpful}</span>}
      {post.affiliation!=='none'&&<span>{post.affiliation==='maker'?'제작·운영 관계자':'제품·비용 지원받음'}</span>}
    </p>
    {(post.task||post.plan)&&<p className="comparison-review-context">{[post.task,post.plan].filter(Boolean).join(' · ')}</p>}
  </>;
}

function ReviewPreview({post,reading,failed}:{post?:Post;reading?:typeof readings[number];failed:boolean}){
  if(post)return <SelectedReview post={post}/>;
  if(reading)return <>
    <h4><a href={reading.sourceUrl} target="_blank" rel="noreferrer">{reading.title}<ArrowUpRight size={16} aria-hidden="true"/></a></h4>
    <p className="comparison-review-excerpt">{reading.summary}</p>
    <p className="comparison-review-byline"><strong>{reading.author}</strong>
      {reading.author!==reading.outlet&&<span>{reading.outlet}</span>}
      <time dateTime={reading.publishedAt}>{dateLabel(reading.publishedAt)} {reading.dateKind==='updated'?'갱신':'게시'}</time></p>
  </>;
  return <p>{failed?'후기를 불러오지 못했습니다.':'아직 등록된 사용 후기가 없습니다.'}</p>;
}

export default async function ComparisonReviewPicks({tools}:{tools:Tool[]}){
  const selections=await Promise.all(tools.map(async tool=>{
    try{
      const [post]=await readCommunityPosts({tool:tool.id,kind:'review',sort:'popular'},undefined,{membersOnly:true,limit:1});
      return {tool,post,failed:false};
    }catch{
      return {tool,post:undefined,failed:true};
    }
  }));
  return <section className="comparison-reviews" aria-labelledby="comparison-reviews-title">
    <div className="section-heading"><div><h2 id="comparison-reviews-title">도구별 추천 글</h2>
      {selections.some(item=>item.post)&&<p>{selections.some(item=>item.post&&item.post.helpful>0)
        ?'회원 후기는 ‘도움 됐어요’가 많은 순서로 고릅니다. 반응 수가 같으면 최근 글을 보여줍니다.'
        :'회원 후기는 최근에 등록된 글부터 보여줍니다.'}</p>}
    </div></div>
    <div className="comparison-review-list" style={{gridTemplateColumns:`repeat(${tools.length},minmax(0,1fr))`}}>
      {selections.map(({tool,post,failed})=>{
        const reading=post?undefined:readings.find(item=>item.toolId===tool.id);
        const label=post?'AIs 회원 후기':readingLabels[reading?.readingType??'']??'외부 사용기';
        return <article key={tool.id}>
          <div className="comparison-review-heading"><h3>{tool.name}</h3>
            {(post||reading)&&<span>{label}</span>}
          </div>
          <ReviewPreview post={post} reading={reading} failed={failed}/>
          {post||failed?<Link className="text-link" href={'/tools/'+tool.id+'#reviews'}>{tool.name} 후기 보기<ArrowRight size={14}/></Link>
            :<Link className="text-link" href={'/community?write=review&tool='+tool.id}>AIs에 {tool.name} 후기 쓰기<ArrowRight size={14}/></Link>}
        </article>;
      })}
    </div>
  </section>;
}
