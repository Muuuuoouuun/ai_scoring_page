'use client';
import {useEffect,useRef,useState} from 'react';
import type {ContentResult,ContentSearch} from '@/lib/global-search';
import Link from './Link';
import SearchRecommendations from './SearchRecommendations';
import SearchWorkspace,{matchingWorkspaceSections} from './SearchWorkspace';
import type {SearchSuggestion} from '@/lib/search-recommendations';
import {api} from './Provider';
import {CompareButton,ToolLogo} from './ToolUI';
import {Search,ArrowRight,ChevronDown} from './Icons';

const labels:Record<string,string>={all:'전체',comparison:'도구 비교',tool:'도구',guide:'가이드',news:'소식·업데이트',event:'행사',community:'커뮤니티'};

const placeholders:Record<string,string>={
 all:'도구, 업무, 행사 검색',tool:'도구 이름이나 하고 싶은 일',
 comparison:'비교할 도구 이름이나 업무',guide:'배우고 싶은 업무나 도구 이름',
 news:'서비스 이름이나 업데이트 내용',event:'행사 이름, 주최사 또는 개최 도시',community:'관심 있는 업무나 글 제목',
};

function ResultRow({item}:{item:ContentResult}){
 if(item.type==='comparison')return <article className="search-pair"><Link href={item.entry?.href||item.href}>
  <div className="search-pair-marks" aria-hidden="true">{item.tools?.map(tool=><ToolLogo key={tool.id} tool={tool} size={42}/>)}</div>
  <div className="search-pair-text"><span>{item.meta}</span><h3>{item.title}</h3><p>{item.summary}</p></div>
  <span className="search-pair-open">{item.entry?.label||'비교표 열기'}<ArrowRight size={16} aria-hidden="true"/></span>
 </Link></article>;
 const tool=item.type==='tool'?item.tools?.[0]:undefined;
 return <article className="search-result-row">
  <Link href={item.href} className="search-result-main">
   {tool&&<span aria-hidden="true"><ToolLogo tool={tool} size={38}/></span>}
   <div><h3>{item.title}</h3><p>{item.summary}</p><span className="metadata">{item.meta}</span></div>
   {!tool&&<ArrowRight size={16} aria-hidden="true"/>}
  </Link>
  {tool&&<CompareButton tool={tool} compact/>}
 </article>;
}

export default function GlobalSearch({initialQuery='',initialType='all',initialTopic='',initialPage=1,recommendations}:{initialQuery?:string;initialType?:string;initialTopic?:string;initialPage?:number;recommendations:{items:SearchSuggestion[];communityUnavailable:boolean}}){
 const [q,setQ]=useState(initialQuery),[submitted,setSubmitted]=useState(initialQuery.trim());
 const [topic,setTopic]=useState(initialTopic);
 const [page,setPage]=useState(initialPage);
 const [type,setType]=useState(Object.hasOwn(labels,initialType)?initialType:'all');
 const activeFilter=useRef<HTMLButtonElement>(null);
 const [retry,setRetry]=useState(0),[showEmpty,setShowEmpty]=useState(false);
 const [response,setResponse]=useState<{key:string;data?:ContentSearch;error?:string}|null>(null);
 const requestKey=JSON.stringify([submitted,type,retry]);
 const current=response?.key===requestKey?response:null;
 const data=current?.data,error=current?.error,loading=Boolean(submitted&&!current);
 useEffect(()=>{
  const button=activeFilter.current,strip=button?.closest<HTMLElement>('.search-types');
  if(!button||!strip)return;
  const reveal=()=>{
   const bounds=strip.getBoundingClientRect(),tab=button.getBoundingClientRect();
   if(tab.left<bounds.left)strip.scrollLeft+=tab.left-bounds.left;
   else if(tab.right>bounds.right)strip.scrollLeft+=tab.right-bounds.right;
  };
  const observer=new ResizeObserver(reveal);
  observer.observe(strip);
  reveal();
  return ()=>observer.disconnect();
 },[type,data]);
 useEffect(()=>{
  if(!submitted)return;
  let alive=true;
  api<ContentSearch>('/api/search?q='+encodeURIComponent(submitted)+'&type='+type)
   .then(data=>{if(alive)setResponse({key:requestKey,data});})
   .catch(e=>{if(alive)setResponse({key:requestKey,error:e.message});});
  return ()=>{alive=false;};
 },[submitted,type,requestKey]);
 function update(query:string,nextType:string){
  setSubmitted(query);setType(nextType);setTopic('');setPage(1);setShowEmpty(false);
  history.replaceState(null,'','/search?q='+encodeURIComponent(query)+'&type='+nextType);
 }
 function selectTopic(id:string){
  setTopic(id);setPage(1);
  const params=new URLSearchParams({q:'',type});
  if(id)params.set('topic',id);
  history.replaceState(null,'','/search?'+params.toString());
 }
 const filters=Object.entries(labels);
 const accountSections=matchingWorkspaceSections(submitted);
 const workspaceMatches=type==='all'?accountSections:[];
 const total=(data?.total||0)+accountSections.length;
 const hasEmpty=data&&filters.some(([id])=>id!=='all'&&id!==type&&!data.counts[id]);
 return <>
  <header className="search-heading">
   <h1>전체 검색</h1><Link className="text-link" href="/explore">조건으로 도구 찾기<ArrowRight size={15}/></Link>
  </header>
  <form className="search-bar global-search-form" role="search" action="/search" method="get" onSubmit={e=>{e.preventDefault();update(q.trim(),type);}}>
   <Search size={20} aria-hidden="true"/><input type="search" name="q" maxLength={160} value={q} onChange={e=>{setQ(e.target.value);if(!e.target.value&&submitted)update('',type);}} aria-label="전체 콘텐츠 검색" placeholder={placeholders[type]}/>
   <input type="hidden" name="type" value={type}/>
   <button className="button primary small" type="submit">검색</button>
  </form>
  <div className="search-types" role="group" aria-label="검색 유형" data-expanded={showEmpty}
   data-align-end={['news','event','community'].includes(type)} id="content-search-types">
   <form className="search-type-options" dir="ltr" action="/search" method="get">
   <input type="hidden" name="q" value={submitted}/>
   {filters.map(([id,label])=><button key={id} ref={type===id?activeFilter:undefined} type="submit" name="type" value={id} aria-pressed={type===id}
    data-empty={Boolean(data&&id!=='all'&&id!==type&&!data.counts[id])} onClick={e=>{e.preventDefault();update(submitted,id);}}>
    {label}{data&&<span> {id==='all'?total:data.counts[id]||0}</span>}
   </button>)}
   {hasEmpty&&<button className="search-types-more" type="button" aria-expanded={showEmpty} aria-controls="content-search-types" onClick={()=>setShowEmpty(!showEmpty)}>
    {showEmpty?'유형 접기':'다른 유형'}<ChevronDown size={13} aria-hidden="true"/>
   </button>}
   </form>
  </div>
  {workspaceMatches.length>0&&<SearchWorkspace sections={workspaceMatches}/>}
  {error&&<p className="error" role="alert">{error}<button className="button ghost small" onClick={()=>setRetry(v=>v+1)}>다시 불러오기</button></p>}
  {loading?<p className="loading" role="status">검색 결과를 불러오고 있습니다.</p>
   :!submitted?<SearchRecommendations type={type} selected={topic} page={page} onSelect={selectTopic} {...recommendations}/>
   :data&&<>
    {data.partial&&<p className="note warning" role="status">커뮤니티 검색을 불러오지 못했습니다. 다른 콘텐츠 결과를 표시합니다.<button className="button ghost small" onClick={()=>setRetry(v=>v+1)}>다시 시도</button></p>}
    <div className="results-meta" role="status"><span>“{submitted}” · {workspaceMatches.length
      ? '마이페이지 메뉴 '+workspaceMatches.length+'개'+(data.results.length?' · 공개 콘텐츠 '+data.results.length+'개':'')
      : data.results.length+'개 결과'}</span>{data.results.length>0&&<span>유형별 관련도순</span>}</div>
    {data.results.length?filters.filter(([id])=>id!=='all').map(([id,label])=>{
     const items=data.results.filter(r=>r.type===id);
     return items.length?<section className="search-result-group" key={id} aria-label={label+' 결과'}>
      <h2>{label} <span>{items.length}</span></h2>
      {items.map(item=><ResultRow key={item.id} item={item}/>)}
     </section>:null;
    }):!workspaceMatches.length&&<div className="empty">
     <h2>검색 결과가 없습니다.</h2>
     <p>{type==='comparison'?'이 검색어에 맞는 비교표가 없습니다. 도구를 직접 골라 비교할 수 있습니다.':'검색어를 줄이거나 다른 유형을 선택해 보세요.'}</p>
     <div className="search-empty-actions">
      {type==='comparison'&&<Link className="button primary" href="/compare#compare-direct">도구 직접 선택</Link>}
      {type!=='all'&&total>0&&<button className={type==='comparison'?'button secondary':'button primary'} onClick={()=>update(submitted,'all')}>전체 결과 보기</button>}
      {type!=='comparison'&&<Link className="button secondary" href="/explore">도구 탐색</Link>}
     </div>
    </div>}
   </>}
 </>;
}
