import Link from '@/components/Link';
import {redirect} from 'next/navigation';
import DirectPicker from './DirectPicker';
import ToolComparison, {ToolPicker} from '@/components/ToolComparison';
import SaveContent from '@/components/SaveContent';
import {ArrowRight,ArrowUpRight} from '@/components/Icons';
import {ToolLogo} from '@/components/ToolUI';
import {catalog,findTool,kindLabels,type Tool} from '@/lib/catalog';
import {comparableMonthlyPrice,formatUsd,getToolPricing} from '@/lib/tool-pricing';
import {workComparisons} from '@/lib/work-comparisons';
import {dateLabel} from '@/lib/content';
import {comparisonFeatures} from '@/lib/comparison-features';
import '../tool-comparison.css';
import '../comparison-start.css';

export const dynamic='force-dynamic';

const documentLimits:Record<string,string>={
  chatgpt:'파일당 512MB·200만 토큰까지',
  claude:'101~1,000쪽은 텍스트만 분석',
};
const pairConditions:Record<string,string>={
  'perplexity,gemini':'Gemini에서 Gmail·Drive까지 조사하려면 Workspace 연결이 필요합니다.',
  'cursor,github-copilot':'Cursor의 실행 영상을 GitHub PR에 넣으려면 공유 설정을 켜세요.',
};

function StartingPairs(){
  return <section aria-label="업무별 비교 조합" className="comparison-start comparison-start-grid">
    {workComparisons.map(({id,task,tools,href,focus,decisionAxis},index)=>{
      const axes=comparisonFeatures(tools);
      const preferredAxis=focus?.axis||(id==='perplexity,gemini'?'심층 조사':undefined);
      const axis=axes.find(item=>item.label===preferredAxis)??axes.find(item=>tools.every(tool=>item.features.has(tool.id)));
      return <article className={'comparison-start-card'+(index===0?' comparison-start-lead':'')} key={href}>
        <h2>{task}</h2>
        <Link className={'comparison-pair comparison-start-action'+(index===0?' comparison-pair-featured':'')} href={href} aria-label={'두 도구 비교, '+tools.map(tool=>tool.name).join(' · ')}>
          두 도구 비교<ArrowRight size={17} aria-hidden="true"/>
        </Link>
        {index===0&&<div className="comparison-start-match">
          <ToolLogo tool={tools[0]} size={128} priority/>
          <span aria-hidden="true">VS</span>
          <ToolLogo tool={tools[1]} size={128} priority/>
        </div>}
        <ul className="comparison-start-products">{tools.map(tool=>{
          const fact=axis?.features.get(tool.id);
          const pricing=getToolPricing(tool.id);
          const monthly=comparableMonthlyPrice(pricing);
          return <li key={tool.id}>
            <div className="comparison-start-identity">
              {index!==0&&<ToolLogo tool={tool} size={78} priority/>}
              <h3><Link href={'/tools/'+tool.id}>{tool.name}</Link></h3>
            </div>
            <p>{fact?.description||tool.summary}</p>
            {index===0&&fact?.condition&&<p className="comparison-start-condition">{documentLimits[tool.id]||fact.condition}</p>}
            {pricing&&monthly!==null&&<small className="comparison-start-price"><strong>{formatUsd(monthly)}/인·월</strong> <span>{pricing.paid.plan}</span></small>}
            {fact&&<small className="comparison-start-source">
              <a href={fact.sourceUrl} target="_blank" rel="noreferrer" aria-label={tool.name+' '+(fact.sourceLabel||'공식 근거')+' (공식 문서, 새 창)'}>{fact.sourceLabel||'공식 근거'} <ArrowUpRight size={12} aria-hidden="true"/></a>
              {fact.checkedAt&&<time dateTime={fact.checkedAt}>{dateLabel(fact.checkedAt)} 확인</time>}
            </small>}
          </li>;
        })}</ul>
        {focus&&<nav className="comparison-start-topics" aria-label={tools.map(tool=>tool.name).join(' · ')+' 업무별 비교'}>
          <Link href={href+'&focus='+focus.key+'#'+focus.key}>{focus.label}<ArrowRight size={15} aria-hidden="true"/></Link>
          <Link href={href+'#work-choice'}>{decisionAxis} 조건 비교<ArrowRight size={15} aria-hidden="true"/></Link>
        </nav>}
        {pairConditions[id]&&<p className="comparison-start-decision">{pairConditions[id]}</p>}
      </article>;
    })}
  </section>;
}

const pickerGroups=Object.entries(kindLabels).map(([kind,label])=>({
  label,
  choices:catalog.filter(tool=>tool.kind===kind).map(({id,name,aliases,logo})=>({id,name,aliases,logo})).sort((a,b)=>a.name.localeCompare(b.name,'ko')),
})).filter(group=>group.choices.length);

export default async function Page({searchParams}:{searchParams:Promise<{ids?:string|string[];focus?:string;first?:string;second?:string}>}){
  const {ids='',focus,first,second}=await searchParams;
  const selected=[...new Set((Array.isArray(ids)?ids.join(','):ids).split(',').map(id=>id.trim()))];
  const tools=selected.map(findTool).filter((tool):tool is Tool=>Boolean(tool)).slice(0,3);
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
      {tools.length
        ?<div className="comparison-masthead-actions">
          {tools.length<3&&<ToolPicker tools={tools}/>}
          {tools.length>1&&<SaveContent type="comparison" target={tools.map(tool=>tool.id).sort().join(',')} title={tools.map(tool=>tool.name).join(' · ')+' 비교'}/>}
        </div>
        :<DirectPicker groups={pickerGroups} initialFirst={firstTool?firstTool.id:''} initialSecond={secondTool&&secondTool.id!==first?secondTool.id:''} initialError={submitted?'서로 다른 두 도구를 선택해 주세요.':''}/>}
    </header>
    {tools.length?<ToolComparison tools={tools} focus={focus}/>:<StartingPairs/>}
  </main>;
}
