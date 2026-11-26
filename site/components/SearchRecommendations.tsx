'use client';

import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,CalendarDays,Clapperboard,Code,Globe,Image as ImageIcon,LayoutGrid,MessagesSquare,Mic,Newspaper,PencilLine,Scale,Search,Users,Workflow} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import type {SearchSuggestion} from '@/lib/search-recommendations';
import Link from './Link';

type Topic={id:string;name:string;icon:LucideIcon;jobs:[string,string][]};
const topics:Topic[]=[
  {id:'writing',name:'글쓰기',icon:PencilLine,jobs:[['문서 초안 쓰기','문서 초안'],['글 다듬기·퇴고','퇴고'],['발표 자료 만들기','슬라이드'],['아이디어 정리','아이디어']]},
  {id:'research',name:'조사',icon:Globe,jobs:[['웹 리서치·출처 확인','출처 확인'],['논문·보고서 읽기','PDF'],['자료 요약','자료 요약'],['학습·노트','노트']]},
  {id:'coding',name:'코딩',icon:Code,jobs:[['코드 작성·리뷰','코드']]},
  {id:'image',name:'이미지',icon:ImageIcon,jobs:[['이미지 만들기','이미지 생성'],['이미지 편집','이미지 편집']]},
  {id:'video',name:'영상',icon:Clapperboard,jobs:[['영상 만들기','영상 생성'],['영상 편집','영상 편집']]},
  {id:'audio',name:'음성',icon:Mic,jobs:[['음성 만들기·더빙','음성 합성'],['받아쓰기·전사','전사']]},
  {id:'meeting',name:'회의·팀',icon:Users,jobs:[['회의 기록·요약','회의'],['팀 지식 정리','위키']]},
  {id:'automation',name:'자동화·데이터',icon:Workflow,jobs:[['반복 업무 자동화','자동화'],['데이터 정리·분석','데이터 분석'],['고객 응대','고객']]},
];

type Kind=SearchSuggestion['type'];
const sections:Record<Kind|'all',{title:string;more?:string;link?:string}>={
  all:{title:'추천 항목'},
  comparison:{title:'추천 비교',more:'비교 홈',link:'/compare'},
  tool:{title:'추천 도구',more:'도구 탐색',link:'/explore'},
  guide:{title:'추천 가이드',more:'모든 가이드',link:'/guides'},
  news:{title:'추천 소식·업데이트',more:'모든 소식',link:'/news'},
  event:{title:'추천 행사',more:'전체 일정',link:'/news?tab=events'},
  community:{title:'추천 커뮤니티 글',more:'커뮤니티 홈',link:'/community'},
};
const kinds:Record<Kind,{name:string;icon:LucideIcon}>={
  guide:{name:'가이드',icon:BookOpen},comparison:{name:'도구 비교',icon:Scale},
  tool:{name:'도구',icon:LayoutGrid},event:{name:'행사',icon:CalendarDays},
  news:{name:'소식·업데이트',icon:Newspaper},community:{name:'커뮤니티',icon:MessagesSquare},
};
const phaseLabels={live:'진행 중',upcoming:'예정',ended:'종료'};

const pageSize=6;

function mixedSuggestions(items:SearchSuggestion[]){
  const groups=Object.keys(kinds).map(kind=>items.filter(item=>item.type===kind));
  const ordered:SearchSuggestion[]=[];
  const rounds=Math.max(...groups.map(group=>group.length));
  for(let i=0;i<rounds;i++){
    for(const group of groups)if(group[i])ordered.push(group[i]);
  }
  return ordered;
}

function pageHref(page:number,topic?:string){
  const params=new URLSearchParams({type:'all'});
  if(topic)params.set('topic',topic);
  if(page>1)params.set('page',String(page));
  return '/search?'+params.toString()+'#search-suggestions';
}

function SuggestionMark({item}:{item:SearchSuggestion}){
  const Icon=kinds[item.type].icon;
  if(item.type==='event'&&item.date)return <span className="search-suggestion-date">
    <small>{Number(item.date.slice(5,7))}월</small><b>{item.date.slice(8,10)}</b>
    {item.endDate&&item.endDate!==item.date&&<small className="search-event-until">– {item.endDate.slice(0,7)!==item.date.slice(0,7)&&Number(item.endDate.slice(5,7))+'월 '}{Number(item.endDate.slice(8,10))}일</small>}
  </span>;
  if(!item.logo)return <Icon size={23} strokeWidth={1.65}/>;
  // The Worker logo endpoint serves a cached small product mark or the bundled asset.
  return <span className={item.secondLogo?'search-suggestion-pair':'search-suggestion-logo'}>
    {[item.logo,item.secondLogo].filter((url):url is string=>Boolean(url)).map(url=>
      // eslint-disable-next-line @next/next/no-img-element
      <img key={url} src={url} alt="" width="42" height="42" loading="lazy"/>)}
  </span>;
}

function SuggestionRow({item,mixed}:{item:SearchSuggestion;mixed:boolean}){
  const name=kinds[item.type].name;
  const eventDate=item.type==='event'?item.date:undefined;
  const published=(item.type==='news'||item.type==='community')&&item.date;
  return <li data-phase={item.phase} data-kind={item.type}><Link className="search-suggestion-link" href={item.href}>
    <span className="search-suggestion-mark" aria-hidden="true"><SuggestionMark item={item}/></span>
    <span className="search-suggestion-copy">
      <span className={published?'search-suggestion-meta search-publication-meta':'search-suggestion-meta'}>
        {(!eventDate||mixed)&&<span>{name}</span>}
        {item.phase&&<span className="search-event-phase" data-phase={item.phase}>{phaseLabels[item.phase]}</span>}
        {eventDate&&<time dateTime={eventDate} aria-label={item.endDate&&item.endDate!==eventDate?eventDate+'부터 '+item.endDate+'까지':eventDate}>{eventDate.slice(0,4)}년</time>}
        {item.source&&<span className={published?'search-suggestion-byline':undefined}>{item.source}</span>}
        {published&&<time className="search-published-date" dateTime={published}><CalendarDays size={12} aria-hidden="true"/>{published.slice(0,10).replaceAll('-','.')}</time>}
      </span>
      <strong>{item.title}</strong>
      {item.detail&&(!published||item.detail!==item.source)&&<span className="search-suggestion-detail">{item.detail}</span>}
    </span>
    <span className="search-suggestion-end" aria-hidden="true">
      {item.phase&&item.phase!=='ended'&&<span>일정 보기</span>}<ArrowRight size={17}/>
    </span>
  </Link></li>;
}

function SuggestionList({items,mixed=false}:{items:SearchSuggestion[];mixed?:boolean}){
  return <ul>{items.map(item=><SuggestionRow key={item.href} item={item} mixed={mixed}/>)}</ul>;
}

export default function SearchRecommendations({type,selected,page,onSelect,items,communityUnavailable}:{
  type:string;selected:string;page:number;onSelect:(topic:string)=>void;items:SearchSuggestion[];communityUnavailable:boolean;
}){
  const tab=Object.hasOwn(sections,type)?type as keyof typeof sections:'all';
  const section=sections[tab];
  const candidates=tab==='all'?items:items.filter(item=>item.type===tab);
  const available=topics.filter(topic=>candidates.some(item=>item.topics.includes(topic.id)));
  const topic=available.find(t=>t.id===selected);
  const filtered=topic?candidates.filter(item=>item.topics.includes(topic.id)):candidates;
  if(topic)filtered.sort((a,b)=>Number(b.primaryTopic===topic.id)-Number(a.primaryTopic===topic.id));
  const totalPages=tab==='all'?Math.max(1,Math.ceil(filtered.length/pageSize)):1;
  const currentPage=Math.min(page,totalPages);
  const ordered=tab==='all'?mixedSuggestions(filtered):filtered;
  const visible=ordered.slice((currentPage-1)*pageSize,currentPage*pageSize);
  const upcoming=tab==='event'?visible.filter(item=>item.phase!=='ended'):visible;
  const past=tab==='event'?visible.filter(item=>item.phase==='ended'):[];
  return <div className="search-discovery" data-compact={available.length<=4} data-type={tab}>
    {available.length>0&&<section className="search-topic-panel" aria-label="업무 분야">
      <div className="search-topic-header"><h2>{tab==='event'?'행사 분야':'업무 분야'}</h2>{topic&&<button type="button" className="search-topic-reset" onClick={()=>onSelect('')}>전체 분야</button>}</div>
      <div className="search-topic-buttons">{available.map(t=><button key={t.id} type="button" className="search-topic-button"
        aria-pressed={t.id===selected} aria-controls="search-suggestions" onClick={()=>onSelect(t.id===selected?'':t.id)}>
        <t.icon size={21} strokeWidth={1.7} aria-hidden="true"/><span>{t.name}</span>
      </button>)}</div>
    </section>}
    <section className="search-suggestions" id="search-suggestions" aria-label={section.title} tabIndex={-1}>
      <header><h2>{topic&&<span>{topic.name} <span aria-hidden="true">/</span> </span>}{section.title}</h2>
        {section.link&&<Link href={section.link}>{section.more}<ArrowUpRight size={14} aria-hidden="true"/></Link>}
      </header>
      {topic&&(tab==='all'||tab==='tool')&&<nav className="search-job-list" aria-label={topic.name+' 세부 업무'}>
        <span>업무 검색</span><div className="search-job-links">{topic.jobs.map(([label,q])=>
          <Link key={label} href={'/search?q='+encodeURIComponent(q)+'&type='+tab}><Search size={13} aria-hidden="true"/>{label}</Link>)}</div>
      </nav>}
      {upcoming.length>0&&<SuggestionList items={upcoming} mixed={tab==='all'}/>}
      {totalPages>1&&<nav className="search-recommendation-pages" aria-label="추천 목록 페이지">
        <span>{currentPage} / {totalPages} 페이지</span>
        {currentPage>1&&<Link rel="prev" href={pageHref(currentPage-1,topic?.id)}><ArrowLeft size={15} aria-hidden="true"/>이전 추천</Link>}
        {currentPage<totalPages&&<Link rel="next" href={pageHref(currentPage+1,topic?.id)}>다음 추천<ArrowRight size={15} aria-hidden="true"/></Link>}
      </nav>}
      {past.length>0&&<div className="search-past-events">
        <h3>지난 행사</h3>
        {past.length>2&&<details key={selected} className="search-past-more"><summary>
          <span className="sr-only">지난 행사 </span><span className="search-past-open">{past.length-2}개 더 보기</span><span className="search-past-close">접기</span>
        </summary><SuggestionList items={past}/></details>}
        <SuggestionList items={past.slice(0,2)}/>
      </div>}
      {visible.length===0&&<p className="search-suggestion-empty">{tab==='community'&&communityUnavailable?'공개 글을 불러오지 못했습니다. 커뮤니티 홈에서 다시 확인해 주세요.':'아직 공개된 추천 항목이 없습니다.'}</p>}
    </section>
  </div>;
}
