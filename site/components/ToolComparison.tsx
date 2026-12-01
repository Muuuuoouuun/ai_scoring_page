import {Fragment,type ReactNode} from 'react';
import Link from './Link';
import {SelectionPickerForm} from '@/app/compare/DirectPicker';
import ComparisonReviewPicks from './ComparisonReviewPicks';
import ComparisonSectionLinks, {ComparisonSourceLink} from './ComparisonSectionLinks';
import ThreeToolPrices from './ThreeToolPrices';
import {ToolPriceSummary} from './ToolPricing';
import {ToolLogo,SaveTool} from './ToolUI';
import {ArrowLeft,ArrowRight,ArrowUpRight,Plus,X,ChevronDown} from './Icons';
import type {RankingOrigin} from '@/lib/model-rankings';
import {catalog,categories,kindLabels,similarTools,type Feature,type Tool} from '@/lib/catalog';
import {comparisonFeatures} from '@/lib/comparison-features';
import {documentFocus,workComparisons} from '@/lib/work-comparisons';
import {dateLabel} from '@/lib/content';
import {getToolPricing,comparableMonthlyPrice,formatUsd} from '@/lib/tool-pricing';

export function ComparisonFileLimits({limits}:{limits:ReadonlyArray<{label:string;value:string}>}) {
 return <ul className="comparison-upload-limits" aria-label="파일당 한도">
  {limits.map(({label,value})=><li key={label}>{label} <strong>{value}</strong></li>)}
 </ul>;
}

function PairDecision({tools,features}:{tools:Tool[];features:ReturnType<typeof comparisonFeatures>}) {
 if(tools.length!==2)return null;
 const pair=workComparisons.find(pair=>pair.tools.every(member=>tools.some(tool=>tool.id===member.id)));
 if(!pair)return null;
 const axis=features.find(row=>row.label===pair.decisionAxis);
 if(!axis||tools.some(tool=>!axis.features.has(tool.id)))return null;
 const [first,second]=tools.map(tool=>getToolPricing(tool.id));
 const monthly=comparableMonthlyPrice(first);
 const commonPrice=first&&second&&monthly!==null&&monthly===comparableMonthlyPrice(second)
  ?{monthly,plans:[first,second]}:null;
 return <aside className="comparison-decision" id="work-choice" aria-label="업무 선택 기준">
  <div className="comparison-decision-heading">
   <h3>{pair.question}</h3>
   {commonPrice&&<p className="comparison-shared-price">두 플랜 모두 1인당 월 <strong>{formatUsd(commonPrice.monthly)}</strong></p>}
  </div>
  <ul className="comparison-use-picks">{tools.map((tool,index)=>{
   const pick=pair.decisions.find(item=>item.toolId===tool.id);
   const source=axis.features.get(tool.id)?.sourceUrl;
   const plan=commonPrice?.plans[index];
   return pick&&source?<li key={tool.id}>
    <strong>{tool.name}</strong>
    <span className="comparison-pick-answer">{pick.label}</span>
    <div className="comparison-pick-links">
     <a className="comparison-pick-source" href={source} target="_blank" rel="noreferrer" aria-label={tool.name+' '+axis.label+' 공식 근거'}>
      <span><span className="comparison-proof-prefix">공식 </span>근거</span><ArrowUpRight size={12} aria-hidden="true"/>
     </a>
     {plan&&<a className="comparison-pick-plan" href={plan.sourceUrl} target="_blank" rel="noreferrer" aria-label={tool.name+' '+plan.paid.plan+' 요금'}>
      <span>{plan.paid.plan} 요금</span><ArrowUpRight size={12} aria-hidden="true"/>
     </a>}
    </div>
   </li>:null;
  })}</ul>
 </aside>;
}

function PriceCriterion({tool}:{tool:Tool}){
 const plan=getToolPricing(tool.id);
 if(!plan){
  const priceSource=tool.sourceUrls.find(url=>/\/pricing(?:[/?#]|$)/.test(url));
  return <><p className="comparison-price-basis"><strong>{tool.pricing||'요금 미확인'}</strong></p>
   <details className="comparison-price-details"><summary>금액·조건 보기</summary>
    <p className="metadata">기본 정보 확인 <time dateTime={tool.checkedAt}>{dateLabel(tool.checkedAt)}</time></p>
    {priceSource?<a className="comparison-feature-source" href={priceSource} target="_blank" rel="noreferrer">공식 요금<ArrowUpRight size={12}/></a>
    :<ComparisonSourceLink toolId={tool.id}>{tool.name} 공식 자료<ArrowRight size={13}/></ComparisonSourceLink>}
   </details></>;
 }
 const monthly=comparableMonthlyPrice(plan);
 const annual=comparableMonthlyPrice(plan,'annual');
 let terms=plan.paid.note||tool.pricing;
 if(plan.paid.monthlyOnly)terms='월 결제만 가능';
 else if(annual!==null){
  terms=`연간 결제 시 월 환산 ${formatUsd(annual)}`;
  if(plan.paid.annualTotal)terms=`연 ${formatUsd(plan.paid.annualTotal)} 선결제 가능`;
 }
 return <>
  <div className="comparison-price-offer">{monthly!==null&&<p className="comparison-monthly">
   <strong>{formatUsd(monthly)}</strong><span>/인·월</span>
   <span className="comparison-monthly-plan">{plan.paid.plan}</span>
  </p>}
  <p className="comparison-billing-term">{terms}</p>
  {plan.modelAccess&&<p className="comparison-model-access">{plan.modelAccess.note} <a href={plan.modelAccess.sourceUrl}>이용 조건</a></p>}</div>
  <details className="comparison-price-details"><summary>금액·조건 보기</summary><ToolPriceSummary toolId={tool.id}/>{monthly!==null&&<p className="metadata">세금과 추가 사용료에 따라 실제 결제액이 달라질 수 있습니다.</p>}</details>
 </>;
}

function EvidenceDates({tool,features}:{tool:Tool;features:(Pick<Feature,'checkedAt'>|undefined)[]}){
 const pricing=getToolPricing(tool.id);
 const dates=[...new Set(features.flatMap(feature=>feature?[feature.checkedAt||tool.checkedAt]:[]))].sort();
 return <>
  <dl className="comparison-check-dates">
   {dates.length>0&&<div><dt>비교 기능</dt><dd>{dates.map((date,index)=><span key={date}>{index>0?' · ':''}<time dateTime={date}>{dateLabel(date)}</time></span>)}</dd></div>}
   <div><dt>기본 기능 정보</dt><dd><time dateTime={tool.checkedAt}>{dateLabel(tool.checkedAt)}</time></dd></div>
   <div><dt>요금</dt><dd>{pricing?<a href={pricing.sourceUrl} target="_blank" rel="noreferrer" aria-label={tool.name+' 공식 요금 근거'}><time dateTime={pricing.checkedAt}>{dateLabel(pricing.checkedAt)}</time></a>:'확인일 없음'}</dd></div>
  </dl>
  <ComparisonSourceLink toolId={tool.id}>{tool.name} 기능 근거<ArrowRight size={13}/></ComparisonSourceLink>
 </>;
}

type Criterion={
 id:string;
 label:string;
 note:string;
 value:(tool:Tool)=>ReactNode;
 commonKey?:(tool:Tool)=>string;
};
function BreakableList({text}:{text:string}){
 return text.split('·').map((word,i)=><Fragment key={i}>{i>0&&<>·<wbr/></>}{word}</Fragment>);
}
function SourceLabel({text}:{text:string}){
 const lastWord=text.lastIndexOf(' ')+1;
 return <span>{text.slice(0,lastWord)}<span className="comparison-source-tail">{text.slice(lastWord)}<ArrowUpRight size={12} aria-hidden="true"/></span></span>;
}
function comparisonCriteria(tools:Tool[],features:ReturnType<typeof comparisonFeatures>):Criterion[]{
 const featureCriteria=features.map((row,index)=>({
  id:'feature-'+index,label:row.label,note:row.note,shared:row.features.size>1||tools.length===1,
  value:(tool:Tool)=>{
   const feature=row.features.get(tool.id);
   if(!feature)return <span className="metadata">등록된 근거 없음</span>;
   return <div className="comparison-feature-fact"><p><strong className="comparison-feature-headline"><BreakableList text={feature.description}/></strong></p>
    {feature.fileLimits&&<ComparisonFileLimits limits={feature.fileLimits}/>}
    {feature.condition&&<p className="comparison-feature-condition"><BreakableList text={feature.condition}/></p>}
    <a className="comparison-feature-source" href={feature.sourceUrl} target="_blank" rel="noreferrer" aria-label={tool.name+' '+(feature.sourceLabel||row.label)+' 공식 근거'}>
      <SourceLabel text={feature.sourceLabel||'공식 근거'}/>
    </a></div>;
  }
 }));
 return [
 ...featureCriteria.filter(row=>row.shared),
 {id:'pricing',label:'요금',note:'플랜·결제 조건',value:tool=><PriceCriterion tool={tool}/>},
 ...featureCriteria.filter(row=>!row.shared),
 {id:'work',label:'활용 업무',note:'등록된 사용 목적',value:tool=><ul className="comparison-uses">{tool.useCases.map(use=><li key={use}>{use}</li>)}</ul>},
 {id:'platforms',label:'이용 환경',note:'서비스 제공 환경',value:tool=>tool.platforms.join(' · '),commonKey:tool=>JSON.stringify([...new Set(tool.platforms)].sort())},
 {id:'korean',label:'한국어',note:'등록된 지원 정보',value:tool=>tool.korean,commonKey:tool=>tool.korean},
 {id:'source',label:'출처·확인일',note:'공식 자료를 확인한 날',value:tool=><EvidenceDates tool={tool} features={features.map(row=>row.features.get(tool.id))}/>},
 ];
}
const statusLabels={supported:'지원',conditional:'조건부 지원',unknown:'확인 필요'};

function ToolEvidence({tool,comparisonSources}:{tool:Tool;comparisonSources:string[]}){
 const sources=[...new Set([...comparisonSources,...tool.sourceUrls])];
 return <details className="comparison-evidence" id={'comparison-details-'+tool.id}>
  <summary>
   <span className="comparison-evidence-title">{tool.name} 기능·조건·출처</span>
   <span className="comparison-evidence-meta">기능 {tool.features.length}개 · 공식 자료 {sources.length}건</span><Plus className="comparison-expand" size={18} aria-hidden="true"/>
  </summary>
  <div className="comparison-evidence-body">
   <h3>주요 기능과 이용 조건</h3>
   <ul className="comparison-features">
    {tool.features.map(feature=><li key={feature.name}>
     <div className="comparison-feature-heading"><h4>{feature.name}</h4><span className={'comparison-feature-status status-'+feature.status}>{statusLabels[feature.status]}</span></div>
     <p>{feature.description}</p>
     <p className="comparison-condition">{feature.condition||'추가 이용 조건은 공식 문서에서 확인하세요.'}</p>
     <a href={feature.sourceUrl} target="_blank" rel="noreferrer" className="text-link">{feature.name} 공식 근거<ArrowUpRight size={13}/></a>
     {feature.checkedAt&&<p className="metadata">기능 확인 <time dateTime={feature.checkedAt}>{dateLabel(feature.checkedAt)}</time></p>}
    </li>)}
   </ul>
   <h3>선택 전에 확인할 점</h3>
   <ul className="bullets comparison-limitations">{tool.limitations.map(limitation=><li key={limitation}>{limitation}</li>)}</ul>
   <h3 id={'comparison-sources-'+tool.id} tabIndex={-1}>확인에 사용한 공식 자료</h3>
   <p className="comparison-source-date">기본 기능 정보 확인 <time dateTime={tool.checkedAt}>{dateLabel(tool.checkedAt)}</time></p>
   <ul className="comparison-sources">{sources.map(url=><li key={url}><a className="text-link" href={url} target="_blank" rel="noreferrer">{url.replace(/^https?:\/\//,'')}<ArrowUpRight size={13}/></a></li>)}</ul>
   <a className="text-link" href={tool.homepage} target="_blank" rel="noreferrer">{tool.name} 공식 사이트<ArrowUpRight size={14}/></a>
  </div>
 </details>;
}

export function ToolPicker({tools,changing}:{tools:Tool[];changing?:Tool}){
 const candidates=catalog.filter(candidate=>!tools.some(tool=>tool.id===candidate.id));
 const label=changing?changing.name+' 변경':'비교할 도구 추가';
 const groups=Object.entries(kindLabels).map(([kind,label])=>({
  label,choices:candidates.filter(tool=>tool.kind===kind).map(({id,name,selectionLabel,aliases,logo})=>({id,name:selectionLabel??name,aliases,logo})),
 })).filter(group=>group.choices.length);
 return <details className={'comparison-picker'+(changing?'':' comparison-add')} name="comparison-pickers">
  <summary aria-label={label}>{changing?<>변경<ChevronDown size={13} aria-hidden="true"/></>:<><Plus size={17} aria-hidden="true"/>도구 추가</>}</summary>
  <SelectionPickerForm groups={groups} selected={tools.map(tool=>tool.id)} changing={changing?.id} label={label}/>
 </details>;
}

function PeerChoices({selected,picker,origin}:{selected:Tool;picker:ReactNode;origin:RankingOrigin|null}){
 const options=new Map<string,{tool:Tool;reason:string}>();
 for(const {serviceId,reason} of origin?.peers??[]){
  const tool=catalog.find(item=>item.id===serviceId);
  if(tool)options.set(tool.id,{tool,reason});
 }
 for(const pair of workComparisons){
  if(!pair.tools.some(tool=>tool.id===selected.id))continue;
  const peer=pair.tools.find(tool=>tool.id!==selected.id);
  if(peer&&!options.has(peer.id))options.set(peer.id,{tool:peer,reason:'업무 · '+pair.task});
 }
 for(const {tool,matches} of similarTools(selected,catalog)){
  if(!options.has(tool.id))options.set(tool.id,{tool,reason:'공통 기능 · '+matches[0].label});
 }
 if(!options.size){
  const sameKind=catalog.filter(tool=>tool.id!==selected.id&&tool.kind===selected.kind);
  const category=sameKind.filter(tool=>tool.category===selected.category);
  for(const tool of category.length?category:sameKind){
   options.set(tool.id,{tool,reason:(category.length?categories[selected.category]:kindLabels[selected.kind])+' 분류'});
  }
 }
 return <div className="comparison-peer-choices">
  {picker}
  {options.size>0&&<nav aria-label="추천 비교 상대" className="comparison-peer-suggestions">
   <h3>바로 비교</h3>
   <ul>{[...options.values()].slice(0,3).map(({tool,reason})=><li key={tool.id}>
    <Link href={'/compare?ids='+selected.id+','+tool.id}>
     <span aria-hidden="true"><ToolLogo tool={tool} size={28}/></span>
     <span><strong>{tool.name}</strong><small>{reason}</small></span>
     <ArrowRight size={15} aria-hidden="true"/>
    </Link>
   </li>)}</ul>
  </nav>}
 </div>;
}

function FeatureLayout({columnsFirst=false}:{columnsFirst?:boolean}){
 return <fieldset className="comparison-feature-layout">
  <legend className="sr-only">기능 비교 보기 방식</legend>
  <label><input type="radio" className="sr-only comparison-columns" name="comparison-feature-layout" value="columns" defaultChecked={columnsFirst}/><span>나란히</span></label>
  <label><input type="radio" className="sr-only" name="comparison-feature-layout" value="wide" defaultChecked={!columnsFirst}/><span>넓게 읽기</span></label>
 </fieldset>;
}

export default function ToolComparison({tools,focus,peerPicker,origin=null}:{tools:Tool[];focus?:string;peerPicker?:ReactNode;origin?:RankingOrigin|null}){
 const single=tools.length===1;
 const selected=tools[0];
 const features=comparisonFeatures(tools);
 const criteria=comparisonCriteria(tools,features);
 const shared=single?[]:criteria.filter(({commonKey})=>commonKey&&tools.every(tool=>commonKey(tool)===commonKey(selected)));
 const visible=criteria.filter(criterion=>!shared.includes(criterion));
 const first=focus===documentFocus.key?visible.find(criterion=>criterion.label===documentFocus.axis):undefined;
 const documentRow=first&&tools.length===2?features.find(row=>row.label===documentFocus.axis):undefined;
 const heroFacts=documentRow&&tools.every(tool=>documentRow.features.get(tool.id)?.shortDescription)?documentRow.features:undefined;
 const compareFileLimits=Boolean(documentRow&&tools.every(tool=>documentRow.features.get(tool.id)?.fileLimits?.length));
 const rows=first?[first,...visible.filter(criterion=>criterion!==first)]:visible;
 const firstFeature=rows.find(criterion=>criterion.id.startsWith('feature-'));

 return <>
  <section aria-label={`선택한 도구 ${tools.length}개, 최대 3개`} className={'comparison-selection'+(single?' comparison-single':'')}>
   <div className="comparison-selected-tools" data-count={tools.length}>
    {origin&&<Link className="comparison-ranking-origin" href={origin.href} aria-label={origin.label+' 랭킹으로 돌아가기'}><ArrowLeft size={15} aria-hidden="true"/>{origin.label}</Link>}
    {tools.map(tool=>{
     const remaining=tools.filter(other=>other.id!==tool.id);
     const removeHref=remaining.length?'/compare?ids='+remaining.map(other=>other.id).join(','):'/compare';
     const actionsId='compare-actions-'+tool.id;
     const fact=heroFacts?.get(tool.id);
     return <article className="comparison-selected-tool" key={tool.id}>
      <Link className="comparison-tool-heading" data-comparison-detail="card" href={'/tools/'+tool.id} aria-label={tool.name+' 상세 보기'}>
       <ToolLogo tool={tool} size={72} priority/>
       <div><h2>{tool.name}</h2><span className="metadata">{tool.vendor}</span></div>
      </Link>
      {fact&&<a className="comparison-hero-fact" href={fact.sourceUrl} target="_blank" rel="noreferrer"
       aria-label={tool.name+' '+fact.shortDescription+' 공식 근거 (새 창)'}>
       <span>{fact.shortDescription}{'\u2060'}<ArrowUpRight size={14} aria-hidden="true"/></span>
      </a>}
      <button className="comparison-manage" type="button" popoverTarget={actionsId} aria-label={tool.name+' 관리'}>관리<ChevronDown size={15} aria-hidden="true"/></button>
      <div id={actionsId} popover="auto" className="comparison-tool-actions" role="group" aria-label={tool.name+' 관리 작업'}>
       <div className="comparison-manage-head"><strong>{tool.name} 관리</strong>
        <button type="button" popoverTarget={actionsId} popoverTargetAction="hide" aria-label={tool.name+' 관리 닫기'}><X size={19} aria-hidden="true"/></button>
       </div>
       <ToolPicker tools={tools} changing={tool}/>
       <span className="comparison-save-tool" title={tool.name+' 도구함에 저장'}><SaveTool tool={tool}/></span>
       <Link className="comparison-remove" aria-label={tool.name+' 비교에서 제거'} title="비교에서 제거" href={removeHref}><X size={16} aria-hidden="true"/><span>비교에서 제거</span></Link>
      </div>
     </article>;
    })}
   </div>
   {!first&&<PairDecision tools={tools} features={features}/>}
   {single&&<PeerChoices selected={selected} picker={peerPicker} origin={origin}/>}
  </section>

  <section className={compareFileLimits?'comparison-basics comparison-files':'comparison-basics'} aria-labelledby="comparison-basics-title" id={first?documentFocus.key:undefined}>
   <div className="section-heading">
    <div className="comparison-basics-intro">
     <h2 id="comparison-basics-title">{first?'PDF 보고서 비교':single?'주요 기능과 요금':'핵심 차이'}</h2>
     <ComparisonSectionLinks/>
     {compareFileLimits&&<FeatureLayout columnsFirst/>}
    </div>
   </div>
   <div className="comparison-desktop">
    <table className="comparison-basics-table">
     <caption className="sr-only">선택한 도구의 업무, 요금 구조, 이용 환경, 한국어 및 출처 비교</caption>
     <colgroup><col className="comparison-criterion-column"/>{tools.map(tool=><col key={tool.id}/>)}</colgroup>
     <thead><tr><th scope="col">비교 기준</th>{tools.map(tool=><th scope="col" key={tool.id}><Link data-comparison-detail="table" href={'/tools/'+tool.id}>{tool.name}</Link></th>)}</tr></thead>
     <tbody>{rows.map((criterion,index)=><tr key={criterion.id} data-criterion={criterion.id} data-priority={index===0?'primary':undefined}>
      <th scope="row">{criterion.label}<span className="comparison-criterion-note">{criterion.note}</span></th>
      {tools.map(tool=><td key={tool.id}>{criterion.value(tool)}</td>)}
     </tr>)}</tbody>
    </table>
   </div>
   <div className="comparison-mobile" data-count={tools.length}>
    {rows.map((criterion,index)=><section className="comparison-criterion" data-criterion={criterion.id} data-priority={index===0?'primary':undefined} key={criterion.id} aria-labelledby={'comparison-criterion-'+criterion.id}>
     <header className="comparison-criterion-heading">
      <h3 id={'comparison-criterion-'+criterion.id}>{criterion.label}</h3>
      {!compareFileLimits&&tools.length===2&&criterion===firstFeature&&<FeatureLayout/>}
     </header>
     <p className="comparison-criterion-note">{criterion.note}</p>
     {tools.length===3&&criterion.id==='pricing'?<ThreeToolPrices tools={tools}/>:<dl>{tools.map(tool=><div key={tool.id}>
      <dt>{tools.length===2&&criterion.id.startsWith('feature-')&&<span className="comparison-criterion-mark" aria-hidden="true"><ToolLogo tool={tool} size={24}/></span>}{tool.name}</dt>
      <dd>{criterion.value(tool)}</dd>
     </div>)}</dl>}
    </section>)}
   </div>
   {shared.length>0&&<div className="comparison-common">
    <h3>공통 조건</h3><dl>{shared.map(criterion=><div key={criterion.id}><dt>{criterion.label}</dt><dd>{criterion.value(selected)}</dd></div>)}</dl>
   </div>}
   {first&&<PairDecision tools={tools} features={features}/>}
  </section>

  <section className="comparison-details-section" aria-labelledby="comparison-details-title">
   <div className="section-heading"><div><h2 id="comparison-details-title" tabIndex={-1}>기능과 공식 근거</h2><p>도구를 펼치면 지원 범위와 공식 문서를 확인할 수 있습니다. 목록에는 확인한 기능만 표시합니다.</p></div></div>
   {tools.map(tool=><ToolEvidence tool={tool} key={tool.id} comparisonSources={features.flatMap(row=>{
    const fact=row.features.get(tool.id);
    return fact?[fact.sourceUrl]:[];
   })}/>)}
  </section>

  <ComparisonReviewPicks tools={tools}/>
  <Link className="text-link comparison-refind" href="/recommend">업무 기준으로 다시 찾기<ArrowRight size={16}/></Link>
 </>;
}
