import Link from './Link';
import {useEffect,useRef} from 'react';
import {ArrowUpRight,ChevronDown} from './Icons';
import {ToolLogo} from './ToolUI';
import {catalog,findTool} from '@/lib/catalog';
import {dateLabel,guides} from '@/lib/content';
import {readingForTool,readingLabel,type ExternalReading} from '@/lib/external-readings';
import {openingSentence} from '@/lib/community-excerpt';

export const defaultReadingTool='notebooklm';
const readingTools=catalog.filter(tool=>readingForTool(tool.id));
const suggestedReadings=['chatgpt','claude','notion',defaultReadingTool].flatMap(id=>readingForTool(id)??[]);
const boardGuide=guides.find(guide=>guide.id==='notion-task-board');
const selectedGuides=[...(boardGuide?[boardGuide]:[]),...guides.filter(guide=>guide!==boardGuide).slice(0,3)];

function Byline({reading,id}:{reading:ExternalReading;id?:string}) {
  return <span className="community-source-byline" id={id}>
    {id&&<span className="sr-only">필자 </span>}<b>{reading.author}</b>
    {reading.author!==reading.outlet&&<span>{id&&<span className="sr-only">매체 </span>}{reading.outlet}</span>}
    {id&&reading.dateKind!=='updated'&&<span className="sr-only">게시일 </span>}
    <time dateTime={reading.publishedAt}>{dateLabel(reading.publishedAt)}{reading.dateKind==='updated'?' 갱신':''}</time>
  </span>;
}

export function FeaturedReading({reading,onSelect,params,compact=false,initiallyExpanded=false}:{reading:ExternalReading;onSelect?:(toolId:string)=>void;params:URLSearchParams;compact?:boolean;initiallyExpanded?:boolean}) {
  const options=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    const details=options.current;
    if(!details)return;
    const media=matchMedia('(max-width: 860px)');
    const summary=details.querySelector('summary');
    const picker=details.parentElement?.querySelector('select');
    let summaryFocused=false;
    function track(event:Event){summaryFocused=event.target instanceof Node&&!!summary?.contains(event.target);}
    function onResize(){
      if(!media.matches&&summaryFocused&&(document.activeElement===summary||document.activeElement===document.body)){
        picker?.focus({preventScroll:true});
      }
    }
    document.addEventListener('focusin',track);
    document.addEventListener('pointerdown',track);
    media.addEventListener('change',onResize);
    return ()=>{
      document.removeEventListener('focusin',track);
      document.removeEventListener('pointerdown',track);
      media.removeEventListener('change',onResize);
    };
  },[compact]);
  const tool=findTool(reading.toolId);
  if(!tool)return null;
  const headingId=onSelect?'community-external-title':'community-feature-kind';
  const lead=openingSentence(reading.summary);
  return <aside className="community-feature-region" aria-labelledby={headingId}>
    <div className="community-feature-panel">
      <div className="community-feature-top">
        <h2 className="community-feature-kind" id={headingId} tabIndex={onSelect?-1:undefined}>
          <span aria-hidden="true"><ToolLogo tool={tool} size={22}/></span>
          <span>{readingLabel(reading)}<span className={onSelect?'sr-only':undefined}> · {tool.name}</span></span>
        </h2>
        {compact&&onSelect&&<details ref={options} className="community-reading-options" open={initiallyExpanded}>
          <summary aria-controls="community-reading-form community-feature-summary">요약·다른 글 보기<ChevronDown size={14} aria-hidden="true"/></summary>
          <label htmlFor="community-reading-tool">읽을 도구</label>
        </details>}
        {onSelect&&<form id="community-reading-form" className="community-reading-form" autoComplete="off" method="get" action="/community#community-external-title"
          onFocus={()=>{if(options.current)options.current.open=true;}}
          ref={node=>{
            if(!node||node.hasAttribute('data-enhanced'))return;
            node.setAttribute('data-enhanced','');
            const picked=new FormData(node).get('reading');
            if(typeof picked==='string'&&picked!==reading.toolId)onSelect(picked);
          }}
          onSubmit={event=>{event.preventDefault();onSelect(String(new FormData(event.currentTarget).get('reading')));}}>
          {Array.from(params,([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
          <span className="community-reading-picker">
            <select id="community-reading-tool" name="reading" autoComplete="off" aria-label="외부 글을 읽을 도구" value={reading.toolId} onChange={event=>onSelect(event.target.value)}>
              {readingTools.map(option=><option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
            <ChevronDown size={14} aria-hidden="true"/>
          </span>
          <button type="submit" className="community-reading-apply" aria-label="선택한 외부 글 보기">보기</button>
        </form>}
      </div>
      <a className="community-feature" href={reading.sourceUrl} target="_blank" rel="noreferrer"
        aria-labelledby="community-feature-title" aria-describedby={headingId+' community-feature-byline community-feature-summary community-feature-action'}>
        <h3 id="community-feature-title">{reading.title}</h3>
        <p className="community-feature-summary" id="community-feature-summary">{lead}{lead.length<reading.summary.length&&<span className="community-feature-summary-rest">{reading.summary.slice(lead.length)}</span>}</p>
        <div className="community-feature-bottom"><Byline reading={reading} id="community-feature-byline"/><span id="community-feature-action" className="community-original">원문 읽기<ArrowUpRight size={15} aria-hidden="true"/><span className="sr-only"> (새 탭)</span></span></div>
      </a>
    </div>
  </aside>;
}

export function ReadingCard({reading,headingId}:{reading:ExternalReading;headingId?:string}) {
  const tool=findTool(reading.toolId);
  const Title=headingId?'h3':'strong';
  const bylineId=headingId&&headingId+'-byline';
  return <a className="community-source-card" href={reading.sourceUrl} target="_blank" rel="noreferrer"
    aria-labelledby={headingId} aria-describedby={bylineId}>
    <span className="community-source-tool">{tool&&<ToolLogo tool={tool} size={22}/>} {tool?.name}</span>
    <Title id={headingId}>{reading.title} <ArrowUpRight size={14} aria-hidden="true"/></Title>
    <p>{reading.summary}</p>
    <Byline reading={reading} id={bylineId}/>
  </a>;
}

export function RelatedReading({toolId}:{toolId:string}) {
  const reading=readingForTool(toolId);
  if(!reading)return null;
  return <aside className="community-related" aria-labelledby="community-related-title">
    <h2 id="community-related-title">같은 도구로 해 본 일 <small>{readingLabel(reading)}</small></h2>
    <ReadingCard reading={reading} headingId="community-related-reading"/>
  </aside>;
}

export function CommunityReading({toolId,featuredToolId}:{toolId:string;featuredToolId:string}) {
  const selectedReadings=suggestedReadings.filter(reading=>reading.toolId!==featuredToolId).slice(0,3);
  const selectedTool=findTool(toolId);
  const relatedGuides=selectedTool?guides.filter(guide=>guide.toolIds.includes(selectedTool.id)):selectedGuides;
  const update=selectedTool?.latestUpdate;
  return <aside className="community-reading" aria-label="함께 읽을 글">
    {!toolId&&<section aria-labelledby="community-more-external-title">
      <div className="community-rail-heading"><h2 id="community-more-external-title">함께 읽을 외부 사용기</h2></div>
      <div className="community-reading-list">{selectedReadings.map(reading=><ReadingCard key={reading.toolId} reading={reading} headingId={'community-reading-'+reading.toolId}/>)}</div>
    </section>}
    <div className="community-rail-heading"><h2>{selectedTool?selectedTool.name+' 관련 자료':'도구 활용 가이드'}</h2>
      {selectedTool?<Link href={'/tools/'+selectedTool.id+'#official'} aria-label={selectedTool.name+' 공식 글·소식 전체 보기'}><ArrowUpRight size={19}/></Link>
        :<Link href="/guides" aria-label="도구 활용 가이드 전체 보기"><ArrowUpRight size={19}/></Link>}
    </div>
    <div className="community-reading-list">
      {relatedGuides.map(guide=>{
        const tool=selectedTool??findTool(guide.toolIds[0]);
        return <Link href={'/guides/'+guide.id} key={guide.id} className="community-reading-row">
          {tool&&<ToolLogo tool={tool} size={36}/>}
          <span><small>{selectedTool?'활용 가이드':tool?.name}</small><strong>{guide.title}</strong></span>
        </Link>;
      })}
      {selectedTool&&update&&<Link className="community-reading-row" href={'/news/'+selectedTool.id}>
        <ToolLogo tool={selectedTool} size={36}/>
        <span><small>서비스 소식 · {update.publishedAt?<time dateTime={update.publishedAt}>{dateLabel(update.publishedAt)}</time>:'게시일 미확인'}</small><strong>{update.title}</strong></span>
      </Link>}
    </div>
    <Link className="community-method-link" href="/about"><span>사용자 평가는 어떻게 집계하나요?</span><ArrowUpRight size={15}/></Link>
  </aside>;
}
