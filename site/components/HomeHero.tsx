import Link from './Link';
import HomeRanking from './HomeRanking';
import {ArrowRight, ArrowUpRight, Search} from './Icons';
import {catalog} from '@/lib/catalog';
import {workComparisons} from '@/lib/work-comparisons';
import {searchTopics} from '@/lib/search-topics';
import {ToolLogo} from './ToolUI';
import QuickCompareNav from './QuickCompareNav';

const tasks = ['보고서 작성', '자료 조사', '이미지 제작'];
const models = catalog.filter(tool => tool.kind === 'model').length;
const quickPairs = workComparisons.slice(0,3);
const quickTopics = quickPairs.map(pair=>({
  label: searchTopics.find(topic=>topic.id===pair.topic)?.name ?? pair.task,
  href: pair.href,
}));

export default function HomeHero() {
  return <div className="paper-hero">
    <div className="paper-hero-backdrop" aria-hidden="true"/>
    <section className="paper-hero-copy" aria-labelledby="discovery-heading">
      <p className="catalog-caption"><i aria-hidden="true"/>등록 서비스 {catalog.length-models}종 · <Link href="/explore?kind=model">모델 {models}종 보기<ArrowRight size={12} aria-hidden="true"/></Link></p>
      <h1 id="discovery-heading">내 일에 맞는 <br/><em>AI 도구</em> 찾기</h1>
      <p className="paper-lede">하려는 일로 검색하고, 기능과 요금을 비교하세요.</p>
      <form className="paper-search" action="/search" role="search">
        <Search size={19} strokeWidth={1.6} aria-hidden="true"/>
        <input type="search" name="q" maxLength={160} aria-label="도구 또는 하고 싶은 일 검색" placeholder="할 일이나 도구 이름"/>
        <button type="submit" aria-label="검색">검색<ArrowRight size={16}/></button>
      </form>
      <div className="paper-examples">
        <span>검색 예시</span>
        {tasks.map(task => <Link key={task} href={'/search?q='+encodeURIComponent(task)}>{task}</Link>)}
      </div>
    </section>
    <section className="paper-pairs" aria-label="업무별 도구 비교">
      <QuickCompareNav topics={quickTopics}>{quickPairs.map(({tools:[first,second],task,href})=>{
        return <li key={href}><Link href={href}>
          <div className="paper-duo" aria-hidden="true"><ToolLogo tool={first} size={32}/><ToolLogo tool={second} size={32}/></div>
          <div className="paper-duo-copy"><small>{task}</small><strong><span>{first.name}</span> <i>vs</i> <span>{second.name}</span></strong></div>
          <ArrowUpRight size={15} aria-hidden="true"/>
        </Link></li>;
      })}</QuickCompareNav>
    </section>
    <HomeRanking/>
  </div>;
}
