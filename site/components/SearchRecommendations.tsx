'use client';

import {ArrowLeft,ArrowRight,ArrowUp,ArrowUpRight,CalendarDays,ChevronDown,ChevronRight,MessagesSquare,Search} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import type {FunctionEvidence,SearchSuggestion} from '@/lib/search-recommendations';
import {seoulDateFromTimestamp} from '@/lib/content';
import {eventPhaseLabel} from '@/lib/event-phase';
import {savedContentKinds} from '@/lib/saved-content-kinds';
import Link from './Link';
import SearchWorkspace from './SearchWorkspace';
import type {WorkspaceTab} from './WorkspaceNavigation';
import {homeFunctionTopics,searchTopics as topics} from '@/lib/search-topics';
import {matchesSearchTopic,suggestionsForTopic} from '@/lib/topic-suggestions';

type Kind=SearchSuggestion['type'];
const personalSection:Record<Kind,WorkspaceTab>={
  comparison:'saved',tool:'library',guide:'saved',news:'saved',event:'saved',community:'activity',
};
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
  ...savedContentKinds,
  comparison:{...savedContentKinds.comparison,name:'도구 비교'},
  news:{...savedContentKinds.news,name:'소식·업데이트'},
  community:{name:'커뮤니티',icon:MessagesSquare},
};

const pageSize=6;
const functionTopics=new Set(homeFunctionTopics.map(topic=>topic.id));
const functionLabels:Record<string,string>={image:'이미지 생성',writing:'문서 작성',automation:'자동화',research:'리서치'};

function mixedSuggestions(items:SearchSuggestion[]){
  const groups=Object.keys(kinds).map(kind=>items.filter(item=>item.type===kind));
  const ordered:SearchSuggestion[]=[];
  const rounds=Math.max(...groups.map(group=>group.length));
  for(let i=0;i<rounds;i++){
    for(const group of groups)if(group[i])ordered.push(group[i]);
  }
  return ordered;
}

function pageHref(type:string,page:number,topic?:string){
  const params=new URLSearchParams({type});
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

function SuggestionRow({item,mixed,feature}:{item:SearchSuggestion;mixed:boolean;feature?:FunctionEvidence}){
  if(feature)return <li className="search-function-row" data-kind={item.type}>
    <Link className="search-suggestion-link search-function-product" href={item.href}>
      <SuggestionMark item={item}/><strong>{item.title}</strong><ChevronRight size={15} aria-hidden="true"/>
    </Link>
    {item.serviceCategory&&<span className="search-function-category"><span className="sr-only">주 분야 </span>{item.serviceCategory}</span>}
    <b className="search-function-name">{feature.outcome}</b>
    <p className="search-suggestion-detail search-function-description">{feature.example?.summary??feature.description}</p>
    <a className="search-function-source" href={feature.example?.sourceUrl??feature.sourceUrl}
      aria-label={item.title+' '+feature.name+(feature.example?' 공식 예시':' 공식 원문')}>{feature.example?'공식 예시':'공식 원문'}<ArrowUpRight size={14} aria-hidden="true"/></a>
    {feature.condition&&<details className="search-function-disclosure">
      <summary aria-label={item.title+' '+feature.name+' 이용 조건'}>
        <span>이용 조건</span><ChevronDown size={13} aria-hidden="true"/>
      </summary>
      <p>{feature.condition}{feature.example&&feature.example.sourceUrl!==feature.sourceUrl&&<>
        {' '}<a href={feature.sourceUrl} aria-label={item.title+' 이용 조건 공식 근거'}>이용 조건 근거<ArrowUpRight size={13} aria-hidden="true"/></a>
      </>}</p>
    </details>}
  </li>;
  const name=kinds[item.type].name;
  const description=item.detail;
  const eventDate=item.type==='event'?item.date:undefined;
  const published=(item.type==='news'||item.type==='community')&&item.date;
  const publishedLabel=published&&(item.type==='community'?seoulDateFromTimestamp(published):published.slice(0,10)).replaceAll('-','.');
  return <li data-phase={item.phase} data-kind={item.type}><Link className="search-suggestion-link" href={item.href}
    data-search-comparison={item.type==='comparison'?'':undefined}>
    <span className="search-suggestion-mark" aria-hidden="true"><SuggestionMark item={item}/></span>
    <span className="search-suggestion-copy">
      <span className={published?'search-suggestion-meta search-publication-meta':'search-suggestion-meta'}>
        {(!eventDate||mixed)&&<span>{name}</span>}
        {item.phase&&<span className="search-event-phase" data-phase={item.phase}>{eventPhaseLabel(item.phase,item.schedulePrecision)}</span>}
        {eventDate&&<time dateTime={eventDate} aria-label={item.endDate&&item.endDate!==eventDate?eventDate+'부터 '+item.endDate+'까지':eventDate}>{eventDate.slice(0,4)}년</time>}
        {item.timeZoneLabel&&<span>{item.timeZoneLabel}</span>}
        {item.source&&<span className={published?'search-suggestion-byline':undefined}>{item.source}</span>}
        {published&&<time className="search-published-date" dateTime={published}><CalendarDays size={12} aria-hidden="true"/>{publishedLabel}</time>}
      </span>
      <strong>{item.title}</strong>
      {description&&(!published||description!==item.source)&&<span className="search-suggestion-detail">{description}</span>}
    </span>
    <span className="search-suggestion-end" aria-hidden="true">
      {item.phase&&item.phase!=='ended'&&<span>일정 보기</span>}<ArrowRight size={17}/>
    </span>
  </Link></li>;
}

function SuggestionList({items,mixed=false,functionId,labelledBy}:{items:SearchSuggestion[];mixed?:boolean;functionId?:string;labelledBy?:string}){
  return <ul aria-labelledby={labelledBy}>{items.map(item=><SuggestionRow key={item.href} item={item} mixed={mixed}
    feature={functionId?item.serviceFeatures?.[functionId]:undefined}/>)}</ul>;
}

function FunctionGroups({topic,items,pageItems}:{topic:string;items:SearchSuggestion[];pageItems:SearchSuggestion[]}){
  const name=functionLabels[topic];
  return <>{[true,false].map(primary=>{
    const matches=(item:SearchSuggestion)=>(item.primaryTopic===topic)===primary;
    const visible=pageItems.filter(matches);
    if(!visible.length)return null;
    const id=primary?'function-primary':'function-additional';
    const groupItems=items.filter(matches);
    const count=groupItems.length;
    const pair=primary&&count===2&&visible.length===2&&visible.every(item=>item.toolId);
    const conditions=primary?[]:groupItems.flatMap(item=>{
      const feature=item.serviceFeatures?.[topic];
      return feature?.condition?[{name:item.title,condition:feature.condition,source:feature.sourceUrl}]:[];
    });
    return <div className="search-function-group" data-primary={primary||undefined} key={id}>
      <div className="search-function-group-head">
        <h3 id={id}>{primary?'주 분야가 '+name+'인 도구':name+'도 지원하는 도구'} <small>{count}개{!primary&&' · 이름순'}</small></h3>
        {pair&&<Link className="search-function-compare" data-search-comparison=""
          href={'/compare?ids='+visible.map(item=>item.toolId).join(',')}
          aria-label={visible.map(item=>item.title).join(' · ')+' 비교'}>두 도구 비교<ArrowRight size={14} aria-hidden="true"/></Link>}
        {conditions.length>1&&<details className="search-function-terms" key={topic+visible[0].href}>
          <summary>이용 조건 {conditions.length}개<ChevronDown size={13} aria-hidden="true"/></summary>
          <dl>{conditions.map(({name,condition,source})=><div key={name}>
            <dt>{name}<a href={source} target="_blank" rel="noreferrer" aria-label={name+' 이용 조건 공식 근거 (새 창)'}>
              공식 근거<ArrowUpRight size={13} aria-hidden="true"/>
            </a></dt>
            <dd>{condition}</dd>
          </div>)}</dl>
        </details>}
      </div>
      {!primary&&<div className="search-function-columns" aria-hidden="true">
        <span>서비스 · 주 분야</span><span>지원 기능</span><span>공식 원문 · 이용 조건</span>
      </div>}
      <SuggestionList items={visible} functionId={topic} labelledBy={id}/>
    </div>;
  })}</>;
}

export default function SearchRecommendations({type,selected,page,onSelect,items,communityUnavailable}:{
  type:string;selected:string;page:number;onSelect:(topic:string)=>void;items:SearchSuggestion[];communityUnavailable:boolean;
}){
  const tab=Object.hasOwn(sections,type)?type as keyof typeof sections:'all';
  const section=sections[tab];
  const candidates=tab==='all'?items:items.filter(item=>item.type===tab);
  function isFunctionTopic(id:string){return tab==='tool'&&functionTopics.has(id);}
  const available=topics.filter(topic=>candidates.some(item=>matchesSearchTopic(item,topic.id,isFunctionTopic(topic.id))));
  const topic=available.find(t=>t.id===selected);
  const filtered=topic?suggestionsForTopic(candidates,topic.id,isFunctionTopic(topic.id)):candidates;
  const toolTopic=tab==='tool'?topic:undefined;
  const serviceFunction=topic&&isFunctionTopic(topic.id)?topic.id:undefined;
  const totalPages=tab==='all'||tab==='community'||toolTopic?Math.max(1,Math.ceil(filtered.length/pageSize)):1;
  const currentPage=Math.min(page,totalPages);
  const ordered=tab==='all'?mixedSuggestions(filtered):filtered;
  const visible=ordered.slice((currentPage-1)*pageSize,currentPage*pageSize);
  const upcoming=tab==='event'?visible.filter(item=>item.phase!=='ended'):visible;
  const past=tab==='event'?visible.filter(item=>item.phase==='ended'):[];
  const showWorkspace=tab!=='all'||(!topic&&currentPage===1);
  const workspace=tab!=='all'&&<SearchWorkspace suggestedTab={personalSection[tab]}/>;
  const jobLinks=topic&&(tab==='all'||tab==='tool')?topic.jobs.map(([label,q])=>
    <Link key={label} href={'/search?q='+encodeURIComponent(q)+'&type='+tab}><Search size={13} aria-hidden="true"/>{label}</Link>):null;
  const jobNavigation=jobLinks&&topic&&<nav className="search-job-list" aria-label={topic.name+' 세부 업무'}>
    <span>{serviceFunction?'세부 업무 검색':'업무 검색'}</span><div className="search-job-links">{jobLinks}</div>
  </nav>;
  const relatedJobs=jobLinks&&topic&&<>
    {jobNavigation}
    <details className="search-job-disclosure" key={topic.id}>
      <summary>세부 업무 검색<ChevronDown size={15} aria-hidden="true"/></summary>
      <nav aria-label={topic.name+' 세부 업무'}>{jobLinks}</nav>
    </details>
  </>;
  const topicPanel=available.length>0&&<section className="search-topic-panel" id={tab==='tool'?'search-functions':undefined}
      tabIndex={tab==='tool'?-1:undefined} aria-label="업무 분야">
      <div className="search-topic-header"><h2>{tab==='event'?'행사 분야':'업무 분야'}</h2>{topic&&<button type="submit" form="search-topic-form" className="search-topic-reset" onClick={e=>{e.preventDefault();onSelect('');}}>전체 분야</button>}</div>
      <form action="/search" method="get" id="search-topic-form" className="search-topic-buttons"><input type="hidden" name="type" value={tab}/>{available.map(t=><button key={t.id} type="submit" name="topic" value={t.id===selected?'':t.id} className="search-topic-button"
        aria-pressed={t.id===selected} aria-controls="search-suggestions" onClick={e=>{e.preventDefault();onSelect(t.id===selected?'':t.id);}}>
        <t.icon size={21} strokeWidth={1.7} aria-hidden="true"/><span>{t.name}</span>
      </button>)}</form>
    </section>;
  const resultCount=toolTopic?'도구 '+filtered.length+'개':tab==='community'?'추천 글 '+filtered.length+'개':undefined;
  return <div className="search-discovery" data-compact={available.length<=4} data-type={tab} data-tool-topic={toolTopic?.id} data-function={serviceFunction} data-workspace={showWorkspace||undefined}>
    {serviceFunction?<div className="search-function-filters">{topicPanel}{jobNavigation}{workspace}</div>:topicPanel}
    {showWorkspace&&tab==='all'&&<SearchWorkspace/>}
    <section className="search-suggestions" id="search-suggestions" aria-label={section.title} tabIndex={-1}>
      <header><h2>{topic&&resultCount?<><span>{topic.name}</span> <small className="search-function-count">{resultCount}</small></>:<>{topic&&<span>{topic.name} <span aria-hidden="true">/</span> </span>}{section.title}</>}</h2>
        {toolTopic&&<Link className="search-function-switch" href="#search-functions">{available.length}개 분야 보기<ArrowUp size={14} aria-hidden="true"/></Link>}
        {section.link&&<Link className={toolTopic?'search-function-explore':undefined} href={section.link}>{section.more}<ArrowUpRight size={14} aria-hidden="true"/></Link>}
      </header>
      {toolTopic&&<nav className="search-function-shortcuts" aria-label="기능별 도구 추천">
        {available.map(t=><Link key={t.id}
          href={pageHref(tab,t.id===toolTopic.id?currentPage:1,t.id)}
          aria-current={t.id===toolTopic.id?'page':undefined}>{t.name}</Link>)}
      </nav>}
      {!serviceFunction&&relatedJobs}
      {serviceFunction?<FunctionGroups topic={serviceFunction} items={filtered} pageItems={visible}/>
        :upcoming.length>0&&<SuggestionList items={upcoming} mixed={tab==='all'}/>}
      {totalPages>1&&<nav className="search-recommendation-pages" aria-label="추천 목록 페이지">
        <span>{currentPage} / {totalPages} 페이지</span>
        {currentPage>1&&<Link data-search-page="" rel="prev" href={pageHref(tab,currentPage-1,topic?.id)}><ArrowLeft size={15} aria-hidden="true"/>이전 페이지</Link>}
        {currentPage<totalPages&&<Link data-search-page="" rel="next" href={pageHref(tab,currentPage+1,topic?.id)}>다음 페이지<ArrowRight size={15} aria-hidden="true"/></Link>}
      </nav>}
      {past.length>0&&<div className="search-past-events">
        <h3>지난 행사</h3>
        {past.length>2&&<details key={selected} className="search-past-more"><summary>
          <span className="sr-only">지난 행사 </span><span className="search-past-open">{past.length-2}개 더 보기</span><span className="search-past-close">접기</span>
        </summary><SuggestionList items={past}/></details>}
        <SuggestionList items={past.slice(0,2)}/>
      </div>}
      {visible.length===0&&<p className="search-suggestion-empty">{tab==='community'&&communityUnavailable?'공개 글을 불러오지 못했습니다. 커뮤니티 홈에서 다시 확인해 주세요.':'아직 공개된 추천 항목이 없습니다.'}</p>}
      {serviceFunction&&relatedJobs}
    </section>
    {workspace}
  </div>;
}
