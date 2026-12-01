import Link from '@/components/Link';
import {redirect} from 'next/navigation';
import DirectPicker from './DirectPicker';
import {ComparisonStartingPairs} from '@/components/ComparisonSectionLinks';
import ToolComparison, {ComparisonFileLimits,ToolPicker} from '@/components/ToolComparison';
import SaveContent from '@/components/SaveContent';
import {ArrowRight,ArrowUpRight} from '@/components/Icons';
import {ToolLogo} from '@/components/ToolUI';
import {catalog,findTool,kindLabels,type Tool} from '@/lib/catalog';
import {comparableMonthlyPrice,formatUsd,getToolPricing} from '@/lib/tool-pricing';
import {workComparisons} from '@/lib/work-comparisons';
import {rankingOriginForService} from '@/lib/model-rankings';
import {searchTopics} from '@/lib/search-topics';
import {dateLabel} from '@/lib/content';
import {comparisonFeatures,supportedComparisonFocus} from '@/lib/comparison-features';
import '../tool-comparison.css';
import '../comparison-start.css';

export const dynamic='force-dynamic';

const pairConditions:Record<string,string>={
  'perplexity,gemini':'Gemini에서 Gmail·Drive까지 조사하려면 Workspace 연결이 필요합니다.',
  'cursor,github-copilot':'Cursor의 실행 영상을 GitHub PR에 넣으려면 공유 설정을 켜세요.',
  'midjourney,adobe-firefly':'Midjourney에서 스타일 참조를 쓸 때는 만들 대상을 설명하는 문장도 입력하세요.',
  'zapier,make':'두 도구 모두 조건에 맞는 경로를 정해진 순서대로 실행합니다.',
};

function ComparisonTopicNav(){
  return <nav className="comparison-topic-nav" aria-label="비교할 업무">
    {searchTopics.map(({id,name,icon:Icon})=>{
      const pair=workComparisons.find(item=>item.topic===id);
      return pair&&<Link key={id} href={'#'+pair.anchor}><Icon size={17} aria-hidden="true"/>{pair.focus?.shortLabel??name}</Link>;
    })}
  </nav>;
}

function StartingPairs(){
  return <ComparisonStartingPairs>
    {workComparisons.map(({id,anchor,task,tools,href,taskHref,focus,decisionAxis},index)=>{
      const axes=comparisonFeatures(tools);
      const preferredAxis=focus?.axis||decisionAxis;
      const axis=axes.find(item=>item.label===preferredAxis)??axes.find(item=>tools.every(tool=>item.features.has(tool.id)));
      const usage=axes.find(item=>item.label==='자동화 사용량');
      return <article id={anchor} tabIndex={-1} className={'comparison-start-card'+(index===0?' comparison-start-lead':'')} key={href}>
        <h2>{focus?.title ?? task}</h2>
        <Link className={'comparison-pair comparison-start-action'+(index===0?' comparison-pair-featured':'')} href={taskHref} aria-label={'두 도구 비교, '+tools.map(tool=>tool.name).join(' · ')}>
          두 도구 비교<ArrowRight size={17} aria-hidden="true"/>
        </Link>
        {index===0&&<div className="comparison-start-match">
          <ToolLogo tool={tools[0]} size={128} priority/>
          <span aria-hidden="true">VS</span>
          <ToolLogo tool={tools[1]} size={128} priority/>
        </div>}
        <ul className="comparison-start-products">{tools.map(tool=>{
          const fact=axis?.features.get(tool.id);
          const usageFact=usage?.features.get(tool.id);
          const pricing=getToolPricing(tool.id);
          const monthly=comparableMonthlyPrice(pricing);
          return <li key={tool.id}>
            <div className="comparison-start-identity">
              {index!==0&&<ToolLogo tool={tool} size={78} priority={index<3}/>}
              <h3><Link href={'/tools/'+tool.id}>{tool.name}</Link></h3>
            </div>
            <p>{fact?.description||tool.summary}</p>
            {index===0&&fact?.fileLimits&&<div className="comparison-start-limits">
              <span>파일 1개 기준</span>
              <ComparisonFileLimits limits={fact.fileLimits}/>
            </div>}
            {pricing&&monthly!==null&&<small className="comparison-start-price"><strong>{formatUsd(monthly)}/인·월</strong> <span>{pricing.paid.plan}</span></small>}
            {monthly===null&&usageFact?.sourceLabel&&<small className="comparison-start-price">
              <a href={usageFact.sourceUrl} target="_blank" rel="noreferrer" aria-label={tool.name+' '+usageFact.sourceLabel+' (공식 문서, 새 창)'}>{usageFact.sourceLabel}<ArrowUpRight size={12} aria-hidden="true"/></a>
            </small>}
            {fact&&<small className="comparison-start-source">
              <a href={fact.sourceUrl} target="_blank" rel="noreferrer" aria-label={tool.name+' '+(fact.sourceLabel||'공식 근거')+' (공식 문서, 새 창)'}>{fact.sourceLabel||'공식 근거'} <ArrowUpRight size={12} aria-hidden="true"/></a>
              {fact.checkedAt&&<time dateTime={fact.checkedAt}>{dateLabel(fact.checkedAt)} 확인</time>}
            </small>}
          </li>;
        })}</ul>
        {focus&&<nav className="comparison-start-topics" aria-label={tools.map(tool=>tool.name).join(' · ')+' 업무별 비교'}>
          <Link href={taskHref+'#'+focus.key}>{focus.label}<ArrowRight size={15} aria-hidden="true"/></Link>
          <Link href={href+'#work-choice'}>{decisionAxis} 조건 비교<ArrowRight size={15} aria-hidden="true"/></Link>
        </nav>}
        {pairConditions[id]&&<p className="comparison-start-decision">{pairConditions[id]}</p>}
      </article>;
    })}
  </ComparisonStartingPairs>;
}

const pickerGroups=Object.entries(kindLabels).map(([kind,label])=>({
  label,
  choices:catalog.filter(tool=>tool.kind===kind).map(({id,name,selectionLabel,aliases,logo})=>({id,name:selectionLabel??name,aliases,logo})).sort((a,b)=>a.name.localeCompare(b.name,'ko')),
})).filter(group=>group.choices.length);

export default async function Page({searchParams}:{searchParams:Promise<{ids?:string|string[];focus?:string;first?:string;second?:string;ranking?:string;model?:string}>}){
  const {ids='',focus,first,second,ranking,model}=await searchParams;
  const selected=[...new Set((Array.isArray(ids)?ids.join(','):ids).split(',').map(id=>id.trim()))];
  const tools=selected.map(findTool).filter((tool):tool is Tool=>Boolean(tool)).slice(0,3);
  const target=tools.map(tool=>tool.id).join(',');
  const savedFocus=supportedComparisonFocus(tools,focus);
  const firstTool=first&&findTool(first);
  const secondTool=second&&findTool(second);
  const submitted=first!==undefined||second!==undefined;
  if(!tools.length&&firstTool&&secondTool&&firstTool.id!==secondTool.id){
    redirect('/compare?ids='+firstTool.id+','+secondTool.id);
  }

  return <main className={'container page tool-comparison'+(tools.length?' has-selection':'')} id="main">
    <header className={'comparison-masthead'+(tools.length?'':' comparison-start-header')}>
      <div className="comparison-title">
        <h1>도구 비교</h1>
        {!tools.length&&<Link href="/explore" className="compare-direct-explore">전체 도구 탐색<ArrowRight size={14} aria-hidden="true"/></Link>}
      </div>
      {tools.length>1
        ?<div className="comparison-masthead-actions">
          {tools.length===2&&<ToolPicker tools={tools}/>}
          <SaveContent type="comparison" target={target} focus={savedFocus} title={tools.map(tool=>tool.name).join(' · ')+(savedFocus?' PDF 분석 비교':' 비교')}/>
        </div>
        :!tools.length&&<DirectPicker groups={pickerGroups} initialFirst={firstTool?firstTool.id:''} initialSecond={secondTool&&secondTool.id!==first?secondTool.id:''} initialError={submitted?'서로 다른 두 도구를 선택해 주세요.':''}/>}
    </header>
    {tools.length?<ToolComparison tools={tools} focus={savedFocus} origin={tools.length===1?rankingOriginForService(ranking,model,tools[0].id):null} peerPicker={tools.length===1&&
      <DirectPicker groups={pickerGroups} initialFirst={tools[0].id} fixedFirst initialSecond="" initialError=""/>}/>:<><ComparisonTopicNav/><StartingPairs/></>}
  </main>;
}
