import Link from './Link';
import {ArrowRight,ArrowUpRight,MessageSquare} from './Icons';
import {ToolLogo} from './ToolUI';
import {findTool} from '@/lib/catalog';
import {dateLabel,guides} from '@/lib/content';
import {readingForTool,readingLabel,type ExternalReading} from '@/lib/external-readings';

const featuredTool='notebooklm';
const selectedReadings=['chatgpt','claude','notion'].flatMap(id=>readingForTool(id)??[]);
const boardGuide=guides.find(guide=>guide.id==='notion-task-board');
const selectedGuides=[...(boardGuide?[boardGuide]:[]),...guides.filter(guide=>guide!==boardGuide).slice(0,3)];

function Byline({reading}:{reading:ExternalReading}) {
  return <span className="community-source-byline">
    <b>{reading.author}</b>{reading.author!==reading.outlet&&<span>{reading.outlet}</span>}
    <time dateTime={reading.publishedAt}>{dateLabel(reading.publishedAt)}{reading.dateKind==='updated'?' 갱신':''}</time>
  </span>;
}

export function FeaturedReading({toolId,discussionId}:{toolId:string;discussionId?:string}) {
  const reading=readingForTool(toolId||featuredTool);
  if(!reading)return null;
  const tool=findTool(reading.toolId);
  const audioStory=reading.toolId===featuredTool;
  return <div className="community-feature-region"><a className="community-feature" href={reading.sourceUrl} target="_blank" rel="noreferrer" title={reading.title}>
    <div className="community-feature-top">{readingLabel(reading)} <span>·</span> {audioStory?'NotebookLM':tool?.name}</div>
    <div className="community-feature-main">
      <h2>{audioStory?<>모임 녹음이 놓친 <br/>작은 목소리</>:reading.title}</h2>
      {audioStory&&<div className="community-audio-mark" aria-hidden="true">
        {tool&&<ToolLogo tool={tool} size={30}/>}
        <div className="community-waveform">{[12,22,14,35,48,27,36,59,43,18,25,11,16,7,4].map((height,i)=><i key={i} style={{height}}/>)}</div>
      </div>}
    </div>
    {audioStory&&<p className="community-feature-summary">녹음을 슬라이드로 옮기자 큰 목소리 위주로 이야기가 정리됐습니다.</p>}
    <div className="community-feature-bottom"><Byline reading={reading}/><span className="community-original">원문<ArrowUpRight size={15} aria-hidden="true"/></span></div>
  </a>
    {audioStory&&discussionId&&<Link className="community-story-discussion" href={'/community/'+discussionId}>
      <MessageSquare size={15} aria-hidden="true"/><span>요약을 원문과 대조하는 법</span>토론 읽기<ArrowRight size={14} aria-hidden="true"/>
    </Link>}
  </div>;
}

export function ReadingCard({reading}:{reading:ExternalReading}) {
  const tool=findTool(reading.toolId);
  return <a className="community-source-card" href={reading.sourceUrl} target="_blank" rel="noreferrer">
    <span className="community-source-tool">{tool&&<ToolLogo tool={tool} size={22}/>} {tool?.name}</span>
    <strong>{reading.title} <ArrowUpRight size={14} aria-hidden="true"/></strong>
    <p>{reading.summary}</p>
    <Byline reading={reading}/>
  </a>;
}

export function RelatedReading({toolId}:{toolId:string}) {
  const reading=readingForTool(toolId);
  if(!reading)return null;
  return <aside className="community-related" aria-labelledby="community-related-title">
    <h2 id="community-related-title">같은 도구로 해 본 일 <small>{readingLabel(reading)}</small></h2>
    <ReadingCard reading={reading}/>
  </aside>;
}

export function CommunityReading({toolId}:{toolId:string}) {
  const selectedTool=findTool(toolId);
  const relatedGuides=selectedTool?guides.filter(guide=>guide.toolIds.includes(selectedTool.id)):selectedGuides;
  const update=selectedTool?.latestUpdate;
  return <aside className="community-reading" aria-label="함께 읽을 글">
    {!toolId&&<section aria-labelledby="community-external-title">
      <div className="community-rail-heading"><h2 id="community-external-title">함께 읽을 외부 사용기</h2></div>
      <div className="community-reading-list">{selectedReadings.map(reading=><ReadingCard key={reading.toolId} reading={reading}/>)}</div>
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
