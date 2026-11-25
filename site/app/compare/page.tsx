import Link from '@/components/Link';
import ToolComparison from '@/components/ToolComparison';
import SaveContent from '@/components/SaveContent';
import {ArrowRight,ArrowUpRight} from '@/components/Icons';
import {ToolLogo} from '@/components/ToolUI';
import {findTool,type Tool} from '@/lib/catalog';
import {workComparisons} from '@/lib/work-comparisons';
import '../tool-comparison.css';

function StartingPairs(){
  return <section aria-label="업무별 비교 조합" className="comparison-start">
    {workComparisons.map(({task,tools,href},index)=>{
      return <Link key={href} className={'comparison-pair'+(index===0?' comparison-pair-featured':'')} href={href}>
        <div className="comparison-pair-caption">{task}<ArrowUpRight size={17} aria-hidden="true"/></div>
        <div className="comparison-pair-tools">
          {tools.map(tool=><div className="comparison-pair-tool" key={tool.id}>
            <ToolLogo tool={tool} size={index===0?64:32}/>
            <div><strong>{tool.name}</strong>{index===0&&<span>{tool.vendor}</span>}</div>
          </div>)}
        </div>
        {index===0&&<span className="comparison-pair-open">두 도구 비교<ArrowRight size={15} aria-hidden="true"/></span>}
      </Link>;
    })}
  </section>;
}

export default async function Page({searchParams}:{searchParams:Promise<{ids?:string|string[];focus?:string}>}){
  const {ids='',focus}=await searchParams;
  const selected=[...new Set((Array.isArray(ids)?ids.join(','):ids).split(',').map(id=>id.trim()))];
  const tools=selected.map(findTool).filter((tool):tool is Tool=>Boolean(tool)).slice(0,3);

  return <main className={'container page tool-comparison'+(tools.length?' has-selection':'')} id="main">
    <header className="comparison-masthead">
      <div>
        <h1>도구 비교</h1>
        {!tools.length&&<p>업무를 고르거나 도구를 최대 3개 선택하세요.</p>}
      </div>
      {tools.length>1
        ?<SaveContent type="comparison" target={tools.map(tool=>tool.id).sort().join(',')} title={tools.map(tool=>tool.name).join(' · ')+' 비교'}/>
        :<Link className="comparison-pick" href="/explore">도구 직접 선택<ArrowRight size={16} aria-hidden="true"/></Link>}
    </header>
    {tools.length?<ToolComparison tools={tools} focus={focus}/>:<StartingPairs/>}
  </main>;
}
