import {Fragment} from 'react';
import Link from './Link';
import HomeRanking from './HomeRanking';
import {ArrowRight,ChevronRight,Search} from './Icons';
import {comparisonFeatures} from '@/lib/comparison-features';
import {homeFunctionTopics,searchTopics} from '@/lib/search-topics';
import {workComparisons} from '@/lib/work-comparisons';
import {ToolLogo} from './ToolUI';
import QuickCompareNav from './QuickCompareNav';
import HomeTaskNav from './HomeTaskNav';

const quickPairs = workComparisons.slice(0,3).map(pair=>{
  const axis=pair.focus && comparisonFeatures(pair.tools).find(item=>item.label===pair.focus?.axis);
  const products=pair.tools.map(tool=>{
    const decision: {label:string;shortLabel?:string}|undefined=pair.decisions.find(item=>item.toolId===tool.id);
    const caption=axis?.features.get(tool.id)?.shortDescription ?? decision?.shortLabel ?? decision?.label;
    return {tool,caption};
  });
  return {...pair,products};
});
const quickTopics=quickPairs.map(({topic,task,taskHref,focus})=>({
  topic, task, label:focus?.shortLabel ?? (topic==='research'?'출처 조사':undefined), href:taskHref,
}));

export default function HomeHero() {
  return <div className="paper-hero">
    <div className="paper-hero-backdrop" aria-hidden="true"/>
    <section className="paper-hero-copy" aria-labelledby="discovery-heading">
      <HomeTaskNav>
        <div className="paper-task-heading">
          <h1 id="discovery-heading">기능별 <span className="paper-task-heading-end"><em>AI</em> 찾기</span></h1>
          <Link className="paper-all-fields" href="/search?type=tool#search-functions" aria-label={searchTopics.length+'개 분야 전체 보기'}>
            <span className="paper-fields-short">전체</span><span className="paper-fields-full">{searchTopics.length}개 분야</span>
            <ChevronRight size={12} aria-hidden="true"/>
          </Link>
        </div>
        <nav className="paper-task-links" aria-label="기능으로 도구 찾기">
          {homeFunctionTopics.map(({id,name,icon:Icon})=>(
            <Link key={id} href={'/search?type=tool&topic='+id+'#search-suggestions'}>
              <Icon size={34} strokeWidth={1.65} aria-hidden="true"/>
              <span>{name}</span>
            </Link>
          ))}
        </nav>
      </HomeTaskNav>
      <form className="paper-search" action="/search" role="search">
        <Search size={19} strokeWidth={1.6} aria-hidden="true"/>
        <input type="search" name="q" maxLength={160} aria-label="도구 또는 하고 싶은 일 검색" placeholder="할 일이나 도구 이름"/>
        <button type="submit" aria-label="검색">검색<ArrowRight size={16}/></button>
      </form>
    </section>
    <HomeRanking/>
    <section className="paper-pairs" aria-label="업무별 도구 비교">
      <QuickCompareNav topics={quickTopics}>{quickPairs.map(({products,task,taskHref,focus})=>
        <li key={taskHref}><Link href={taskHref}>
          <span className="sr-only">{focus?.title ?? task} 비교</span>
          {products.map(({tool,caption},index)=><Fragment key={tool.id}>
              {index>0&&<span className="paper-pair-vs" aria-hidden="true">vs</span>}
              <span className="paper-pair-product">
                <span className="paper-pair-mark" aria-hidden="true"><ToolLogo tool={tool} size={35}/></span>
                <strong>{tool.name}</strong>
                {caption&&<small>{caption}</small>}
              </span>
            </Fragment>)}
          <ArrowRight className="paper-pair-arrow" size={15} aria-hidden="true"/>
        </Link></li>
      )}</QuickCompareNav>
    </section>
  </div>;
}
