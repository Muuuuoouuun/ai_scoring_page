'use client';
import Link from '@/components/Link';
import {WorkspaceNavigation,workspaceHref,workspaceSection,type WorkspaceTab} from './WorkspaceNavigation';
import {PreferredGenres} from './PreferredGenres';
import {useEffect,useRef,useState} from 'react';
import {api,useApp} from './Provider';
import {timestampDateLabel} from '@/lib/content';
import {savedContentKind} from '@/lib/saved-content-kinds';
import {savedComparisonHref} from '@/lib/saved-comparison';
import {catalog} from '@/lib/catalog';
import {ToolLogo} from './ToolUI';
import {today,horizonEndDate,money,summarizeContracts,actualTotals,type Payment,type Contract} from '@/lib/billing';
import TermsEditor from './TermsEditor';
import {type PrivateRecord,RecordForm,statusLabels,recordNames,billingRevision} from './RecordForm';
import Modal from './Modal';
import Savings from './Savings';
import BillingReport from './BillingReport';
import Preferences from './Preferences';
import WorkspaceActivity from './WorkspaceActivity';
import {filterWorkspaceLibrary} from './workspace-library-search';
import {LibraryToolRow,LibraryCollectionRow} from './WorkspaceLibraryRows';
import Notifications from './Notifications';
import ServiceInsights from './ServiceInsights';
import CancellationHelp from './CancellationHelp';
import {Wallet,Plus,ArrowRight,Edit,Trash2,LogOut,CheckSquare,User,ChevronRight} from './Icons';
const starterTools=catalog.filter(tool=>['chatgpt','notion','figma'].includes(tool.id));

export default function MyWorkspace({initialTab}:{initialTab?:string}){const {user,toast}=useApp(),[tab,setTab]=useState<WorkspaceTab>(workspaceSection(initialTab).id),[records,setRecords]=useState<PrivateRecord[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[version,setVersion]=useState(0),[form,setForm]=useState<{kind:string;record?:PrivateRecord;toolId?:string;collectionId?:string}|null>(null),[status,setStatus]=useState('all'),[collection,setCollection]=useState(''),[libraryQuery,setLibraryQuery]=useState(''),[period,setPeriod]=useState(3),[deleteTarget,setDeleteTarget]=useState<PrivateRecord|null>(null),[busy,setBusy]=useState(false);const librarySearchInput=useRef<HTMLInputElement>(null);
const collectionFilter=useRef<HTMLSelectElement>(null);
const firstSavedEntry=useRef<string|null>(null);
useEffect(()=>{
  const id=firstSavedEntry.current;
  if(!id)return;
  if(!user||tab!=='library'){firstSavedEntry.current=null;return;}
  if(loading||!records.some(record=>record.id===id))return;
  firstSavedEntry.current=null;
  const heading=document.getElementById('workspace-entry-'+id);
  if(heading&&document.activeElement===document.body){
    (heading.querySelector<HTMLElement>('a,button')||heading).focus();
  }
},[loading,records,tab,user]);

const needsRecords=tab!=='activity';const refresh=()=>setVersion(v=>v+1);useEffect(()=>{if(!user||!needsRecords){setLoading(false);return;}let alive=true;setLoading(true);setError('');api<{records:PrivateRecord[]}>('/api/workspace').then(d=>{if(alive)setRecords(d.records);}).catch(e=>{if(alive)setError(e.message);}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[user,version,needsRecords]);
useEffect(()=>{
  function restoreTab(){
    if(window.location.pathname!=='/my')return;
    const next=workspaceSection(new URLSearchParams(window.location.search).get('tab')??undefined).id;
    const menu=document.activeElement?.closest('.my-nav');
    menu?.querySelector<HTMLAnchorElement>('a[href="'+workspaceHref(next)+'"]')?.focus({preventScroll:true});
    setTab(next);
    setForm(null);
    setDeleteTarget(null);
  }
  window.addEventListener('popstate',restoreTab);
  return ()=>window.removeEventListener('popstate',restoreTab);
},[]);
function selectTab(next:WorkspaceTab){
  const href=workspaceHref(next);
  if(next===tab){
    window.history.replaceState(window.history.state,'',href);
    return;
  }
  window.history.pushState(window.history.state,'',href);
  setTab(next);
}
async function remove(){if(!deleteTarget)return;setBusy(true);try{await api('/api/workspace',{method:'POST',body:JSON.stringify({action:'delete',kind:deleteTarget.kind,id:deleteTarget.id,...billingRevision(deleteTarget.kind,deleteTarget.payload,deleteTarget.id,records)})});setDeleteTarget(null);toast('기록을 삭제했습니다.');refresh();}catch(e){toast((e as Error).message);}finally{setBusy(false);}}if(!user){
  const section=workspaceSection(tab),Icon=section.icon;
  return <>
    <div className="page-title"><div><h1>마이페이지</h1><p>저장한 도구와 콘텐츠, 내 구독을 한곳에서 관리하세요.</p></div></div>
    <div className="my-layout">
      <WorkspaceNavigation tab={tab} onSelect={selectTab}/>
      <section className="workspace-welcome" aria-labelledby="workspace-section-title">
        <span className="workspace-section-icon" aria-hidden="true"><Icon size={28} strokeWidth={1.65}/></span>
        <h2 id="workspace-section-title">{section.label}</h2>
        <p>{section.description}</p>
        <div className="workspace-entry-actions">
          <a className="button primary" href={'/signin-with-chatgpt?return_to='+encodeURIComponent(workspaceHref(tab))} target="_top">ChatGPT로 로그인<ArrowRight size={16} aria-hidden="true"/></a>
          {tab==='library'&&<Link href="/explore" className="text-link">도구 둘러보기<ArrowRight size={15} aria-hidden="true"/></Link>}
          {tab==='activity'&&<Link href="/community" className="text-link">커뮤니티로<ArrowRight size={15} aria-hidden="true"/></Link>}
          {tab==='saved'&&<Link href="/guides" className="text-link">가이드 둘러보기<ArrowRight size={15} aria-hidden="true"/></Link>}
        </div>
        {tab==='settings'&&<PreferredGenres label="이 브라우저의 관심 분야"/>}
      </section>
    </div>
  </>;
}
const accountName=user.name?.trim();
const showAccountName=accountName&&accountName!=='회원'&&!/\S+@\S+/.test(accountName);
const libs=records.filter(r=>r.kind==='library'),subs=records.filter(r=>r.kind==='subscription'),collections=records.filter(r=>r.kind==='collection');let totals:ReturnType<typeof summarizeContracts>|null=null;try{totals=summarizeContracts(subs.map(r=>({id:r.id,...r.payload} as Contract)),today(),horizonEndDate(today(),period));}catch{}const selectedCollection=collections.some(item=>item.id===collection)?collection:'';
const hasTools=libs.length>0;
const hasLibraryEntries=hasTools||collections.length>0;
const libraryUnavailable=tab==='library' && Boolean(error) && !hasLibraryEntries;
const {visibleTools:visibleLibs,visibleCollections,hasQuery,terms}=filterWorkspaceLibrary(libs,collections,hasLibraryEntries?libraryQuery:'',status,hasTools?selectedCollection:'');
const filteringLibrary=hasQuery||(hasTools&&(status!=='all'||Boolean(selectedCollection)));
function clearLibraryFilters(){setLibraryQuery('');setStatus('all');setCollection('');}
function startLibraryEntry(toolId?:string){
  clearLibraryFilters();
  setForm({kind:'library',toolId});
}
function openLibraryCollection(id:string){
  setLibraryQuery('');
  setStatus('all');
  setCollection(id);
  collectionFilter.current?.focus();
}
const payments=records.filter(r=>r.kind==='payment');const actual=actualTotals(payments.map(r=>({id:r.id,...r.payload} as Payment)),today().slice(0,7)+'-01',today());const rowActions=(r:PrivateRecord)=><div className="actions">{r.kind==='subscription'&&<button className="button ghost small" aria-label={r.payload.name+' 조건 이력'} onClick={()=>setForm({kind:'terms',record:r})}>조건 이력</button>}<button className="button ghost small" onClick={()=>setForm({kind:r.kind,record:r})} aria-label={(r.payload.name||r.payload.title||recordNames[r.kind]+' '+(r.payload.entryType==='refund'?'환불':'결제')+' '+(r.payload.date||''))+' 수정'}><Edit size={14}/>수정</button><button className="icon-button" aria-label={(r.payload.name||r.payload.title||recordNames[r.kind]+' '+(r.payload.entryType==='refund'?'환불':'결제')+' '+(r.payload.date||''))+' 삭제'} onClick={()=>setDeleteTarget(r)}><Trash2 size={15}/></button></div>;return <><div className="page-title workspace-account-title"><div><h1>마이페이지</h1>
    <p className="workspace-account-identity"><User size={16} aria-hidden="true"/>{showAccountName?<><bdi>{accountName}</bdi><span>님의 개인 공간</span></>:'나의 개인 공간'}</p>
  </div><a className="button ghost small" href="/signout-with-chatgpt?return_to=/" target="_top"><LogOut size={14}/>로그아웃</a></div><div className="my-layout"><WorkspaceNavigation tab={tab} onSelect={selectTab}/><div>{needsRecords&&error&&<>
    {libraryUnavailable&&<div className="section-heading"><h2>내 도구함</h2></div>}
    <div className="error" role="alert">{error}<button className="button ghost small" onClick={refresh}>다시 불러오기</button></div>
  </>}{tab==='activity'?<WorkspaceActivity key={user.draftOwner} owner={user.draftOwner}/>:loading?<p className="loading">개인 기록을 불러오고 있습니다.</p>:libraryUnavailable?null:tab==='library'?<>
    <div className="section-heading"><h2>내 도구함 <span className="metadata" style={{display:'inline',marginLeft:6}}>{libs.length}개</span></h2>
      {hasLibraryEntries&&<div className="actions">
        <button className="button ghost small" onClick={()=>setForm({kind:'collection'})}>모음 만들기</button>
        <button className="button primary small" onClick={()=>{if(!hasTools)clearLibraryFilters();setForm({kind:'library'});}}><Plus size={15}/>{hasTools?'도구 추가':'첫 도구 추가'}</button>
      </div>}
    </div>
    {hasLibraryEntries&&<>
      <div className="library-toolbar"><div className="workspace-library-search" role="search" aria-label={hasTools?'내 도구함':'내 모음'}>
        <label htmlFor="workspace-library-query">{hasTools?'내 도구함에서 검색':'내 모음에서 검색'}</label>
        <input id="workspace-library-query" ref={librarySearchInput} type="search" value={libraryQuery}
          placeholder={hasTools?'도구 이름, 사용 목적, 메모, 모음':'모음 이름 또는 설명'} onChange={event=>setLibraryQuery(event.target.value)}/>
      </div>
      {hasTools&&<div className="filters">
        <select aria-label="사용 상태 필터" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">모든 상태</option>{['using','trial','interested','stopped'].map(s=><option value={s} key={s}>{statusLabels[s]}</option>)}</select>
        <select ref={collectionFilter} aria-label="모음 필터" value={selectedCollection} onChange={e=>setCollection(e.target.value)}><option value="">모든 모음</option>{collections.map(c=><option value={c.id} key={c.id}>{c.payload.name}</option>)}</select>
      </div>}
      </div>
      {filteringLibrary&&<div className="workspace-library-results">
        <p role="status">{hasTools&&'도구 '+visibleLibs.length+'개'}{hasQuery&&(hasTools?' · ':'')+'모음 '+visibleCollections.length+'개'}</p>
        <button className="text-link" type="button" onClick={()=>{clearLibraryFilters();librarySearchInput.current?.focus();}}>{hasTools?(hasQuery?'검색·필터 초기화':'필터 초기화'):'검색 초기화'}</button>
      </div>}
    </>}
    {visibleLibs.map(record=><LibraryToolRow key={record.id} record={record} terms={terms}
      collection={collections.find(group=>group.id===record.payload.collection)} actions={rowActions(record)}/>)}
    {!hasLibraryEntries&&<section className="library-empty" aria-labelledby="library-start-title">
      <div className="library-start-intro">
        <h3 id="library-start-title">어떤 도구를 쓰고 있나요?</h3>
        <p>사용 목적과 요금제를 기록하세요. 직접 등록도 가능해요.</p>
        <div className="workspace-empty-actions">
          <button className="button primary" onClick={()=>startLibraryEntry()}>첫 도구 추가</button>
          <button className="button ghost small" onClick={()=>setForm({kind:'collection'})}>모음 만들기</button>
        </div>
      </div>
      <div className="library-start-picks">
        <h4 id="library-pick-title">등록할 도구 선택</h4>
        <ul className="library-start-tools" aria-labelledby="library-pick-title">
          {starterTools.map(tool=><li key={tool.id}>
            <button type="button" onClick={()=>startLibraryEntry(tool.id)} aria-label={tool.name+' 선택, '+tool.useCases[0]}>
              <span aria-hidden="true"><ToolLogo tool={tool} size={38}/></span>
              <span className="library-start-name"><strong>{tool.name}</strong><small>{tool.useCases[0]}</small></span>
              <ChevronRight size={16} aria-hidden="true"/>
            </button>
          </li>)}
        </ul>
      </div>
    </section>}
    {filteringLibrary&&!visibleLibs.length&&(!hasQuery||!visibleCollections.length)&&<div className="empty">
      <h3>{hasTools?(hasQuery?'검색 조건에 맞는 도구나 모음이 없습니다.':'선택한 조건에 맞는 도구가 없습니다.'):'검색어에 맞는 모음이 없습니다.'}</h3>
      <p>{hasTools?(hasQuery?'검색어 또는 필터를 바꿔보세요.':'사용 상태나 모음을 바꿔보세요.'):'다른 모음 이름이나 설명으로 검색해 보세요.'}</p>
    </div>}
    {visibleCollections.length>0&&<section className="line-section library-collections"><h3>업무별 모음</h3>
      {visibleCollections.map(record=><LibraryCollectionRow key={record.id} record={record} terms={terms}
        members={libs.filter(tool=>tool.payload.collection===record.id)} actions={rowActions(record)} onOpen={openLibraryCollection}
        onAdd={collectionId=>setForm({kind:'library',collectionId})}/>)}
    </section>}
    {hasTools&&<Link className="text-link workspace-library-recommend" href="/recommend">내 도구로 방법 찾기<ArrowRight size={14}/></Link>}
    {!filteringLibrary&&<ServiceInsights records={records} onEdit={record=>setForm({kind:record.kind,record})} onAddSubscription={toolId=>setForm({kind:'subscription',toolId})}/>}
  </>:tab==='saved'?<><div className="section-heading"><h2>저장한 콘텐츠</h2><Link className="text-link" href="/guides">가이드 탐색<ArrowRight size={14}/></Link></div>{records.filter(r=>r.kind==='saved').length?records.filter(r=>r.kind==='saved').map(r=>{
    const p=r.payload;
    const {icon:ContentIcon,name:kindName}=savedContentKind(p.type);
    const href=p.type==='event'?'/news?tab=events#'+encodeURIComponent(p.target):p.type==='comparison'?savedComparisonHref(p.target,p.focus):(p.type==='guide'?'/guides/':p.type==='news'?'/news/':'/tools/')+p.target;
    return <div className="record-row" key={r.id}><ContentIcon size={19} aria-hidden="true"/><div><h3><Link href={href}>{p.title}</Link></h3><span className="metadata">{kindName} · 저장 <time dateTime={r.created_at}>{timestampDateLabel(r.created_at)}</time></span>{p.reason&&<p>선택 이유: {p.reason}</p>}{p.outcome&&<p>사용 결과: {p.outcome}</p>}{p.note&&<p>{p.note}</p>}</div><button className="button ghost small" onClick={()=>setForm({kind:'saved',record:r})}>기록 수정</button><button className="icon-button" aria-label={p.title+' 저장 삭제'} onClick={()=>setDeleteTarget(r)}><Trash2 size={16}/></button></div>;}):<div className="empty"><h3>저장한 콘텐츠가 없습니다.</h3><p>비교표·가이드·소식을 저장해 여기서 다시 열어보세요.</p><div className="actions workspace-entry-actions" style={{justifyContent:'center'}}><Link className="button secondary" href="/compare">도구 비교하기</Link><Link className="button ghost" href="/guides">활용 가이드 보기</Link></div></div>}</>:tab==='subscription'?<><div className="section-heading"><h2>구독·결제</h2><div className="actions"><button className="button ghost small" disabled={!subs.length} onClick={()=>setForm({kind:'payment'})}>결제 기록</button><button className="button primary small" onClick={()=>setForm({kind:'subscription'})}><Plus size={15}/>구독 추가</button></div></div>{totals&&<><div className="money-grid">{Object.entries(totals.currencies).map(([currency,t])=><div className="money-card" key={currency}><small>{currency} · 갱신 계약 월 환산</small><strong>{money(Math.round(t.monthly),currency)}</strong><p>확인된 계약 금액 ÷ 결제 주기의 개월 수</p><div className="line-section" style={{marginTop:16,paddingTop:13}}><small>이번 달 실제 기록</small><p style={{fontSize:16,color:'var(--ink)'}}>{actual[currency]!=null?money(actual[currency],currency):'기록 없음'}</p></div></div>)}</div>{(totals.unknownDates>0||totals.unknownFutureAmounts>0||totals.unknownTax>0||totals.variable>0)&&<p className="note warning" style={{marginTop:15}}>조건 미확인: 결제일 {totals.unknownDates}건 · 예정 금액 {totals.unknownFutureAmounts}회 · 세금 {totals.unknownTax}건. 사용량 과금 {totals.variable}건의 추가 청구는 총액에 포함되지 않습니다.</p>}{(totals.pendingTerms>0||totals.conflictingHistory>0)&&<p className="note warning">조건 확인 대기 {totals.pendingTerms}건 · 번들 조건 충돌 {totals.conflictingHistory}건. 조건 이력을 확인해주세요.</p>}{totals.unknownRemaining>0&&<p className="note warning" style={{marginTop:15}}>잔여 청구 횟수 미확인 {totals.unknownRemaining}건이 있습니다. 예상 합계에 포함하지 않았으며, 청구가 없다는 뜻은 아닙니다.</p>}{totals.unknown>0&&<p className="note warning" style={{marginTop:15}}>금액을 확정할 수 없는 계약 {totals.unknown}건은 합계에서 제외했습니다. 요금·좌석 수·과금 방식을 확인하세요.</p>}</>}{!subs.length?<div className="empty"><h3>등록된 구독이 없습니다.</h3><p>금액·주기·결제일을 기록하면 월 환산 비용과 다음 청구를 확인할 수 있습니다.</p><button className="button secondary" onClick={()=>setForm({kind:'subscription'})}>구독 추가</button></div>:<>{subs.map(r=><article className="record-row" key={r.id}><Wallet size={20}/><div><h3>{r.payload.name}<span className="badge gray">{statusLabels[r.payload.status]}</span></h3><p>{r.payload.plan||'요금제 미입력'} · {r.payload.amount==null?'금액 미입력':money(r.payload.amount,r.payload.currency)}{r.payload.amountBasis==='perSeat'?' (좌석당)':''}{r.payload.pricingMode==='usage'?' · 사용량 청구':r.payload.pricingMode==='hybrid'?' · 기본료 + 사용량':''} / {r.payload.cycle==='custom'?r.payload.cycleMonths+'개월':({monthly:'월',quarterly:'3개월',annual:'년',manual:'직접 기록'} as Record<string,string>)[r.payload.cycle]}</p><span className="metadata">다음 결제 {r.payload.nextDate||'미확인'}{r.payload.endDate?' · 이용 종료 '+r.payload.endDate:''}</span>{r.payload.priceChangesAt&&<p>새 요금 적용 {r.payload.priceChangesAt} · {r.payload.renewalAmount==null?'요금 미확인':money(r.payload.renewalAmount,r.payload.currency)}</p>}{r.payload.personalShare!=null&&<p>기록한 내 부담액 {money(r.payload.personalShare,r.payload.currency)} · 계약 총액과 별도</p>}{r.payload.usageBudget!=null&&<p>사용량 예산 {money(r.payload.usageBudget,r.payload.currency)} · 예상 청구액 아님</p>}</div>{rowActions(r)}</article>)}<BillingReport records={records}/></>}<section className="line-section"><h3>실제 결제·환불 기록</h3><div className="actions" style={{marginTop:12}}>{Object.entries(actual).map(([c,total])=><span className="badge gray" key={c}>이번 달 순지출 {money(total,c)}</span>)}</div><p className="metadata">직접 입력한 결제에서 해당 월 환불을 차감합니다. 카드사 전체 내역이 아닙니다.</p>{payments.length?payments.map(r=><div className="record-row" key={r.id}><Wallet size={18}/><div><h3>{subs.find(s=>s.id===r.payload.subscriptionId)?.payload.name}</h3><p>{r.payload.date} · {r.payload.entryType==='refund'?'환불 −':'결제 '}{money(r.payload.amount,r.payload.currency)}{r.payload.note?' · '+r.payload.note:''}</p><p>실제 개인 {r.payload.entryType==='refund'?'환불액':'부담액'} {r.payload.personalAmount==null?'미확인':money(r.payload.personalAmount,r.payload.personalCurrency||r.payload.currency)}</p>{r.payload.settledAmount!=null&&<p>실제 정산 {money(r.payload.settledAmount,r.payload.settledCurrency||'KRW')} · 수수료 포함, 원 통화 금액과 별도 표시</p>}</div>{rowActions(r)}</div>):<p className="note" style={{marginTop:15}}>아직 기록이 없습니다. 결제 완료 내역을 직접 추가하세요. 예상 비용을 실제 지출로 표시하지 않습니다.</p>}</section></>:tab==='savings'?<Savings records={records} onSaved={refresh}/>:tab==='cancellation'?<><div className="section-heading"><h2>해지 기록</h2><button className="button primary small" disabled={!subs.length} onClick={()=>setForm({kind:'cancellation'})}><Plus size={15}/>기록 추가</button></div><CancellationHelp records={subs}/>{records.filter(r=>r.kind==='cancellation').map(r=><div className="record-row" key={r.id}><CheckSquare size={19}/><div><h3>{subs.find(s=>s.id===r.payload.subscriptionId)?.payload.name}<span className="badge gray">{{prepare:'해지 준비',requested:'신청함',confirmed:'확인됨',ended:'종료됨'}[r.payload.stage as string]}</span></h3><p>{r.payload.note}</p><span className="metadata">{r.payload.endDate?'이용 종료 '+r.payload.endDate:'종료일 미확인'}</span></div>{rowActions(r)}</div>)}{!subs.length&&<p className="note" style={{marginTop:16}}>해지 기록을 연결할 구독을 먼저 등록하세요.</p>}</>:tab==='notifications'?<Notifications onChanged={refresh}/>:tab==='settings'?<Preferences records={records} onSaved={refresh}/>:null}</div></div>{form&&<Modal title={form.kind==='terms'?'계약 조건 이력':recordNames[form.kind]+(form.record?' 수정':' 추가')} onClose={()=>setForm(null)}>{form.kind==='terms'?<TermsEditor record={form.record!} onSaved={()=>{setForm(null);toast('조건 이력을 저장했습니다.');refresh();}}/>:<RecordForm kind={form.kind} record={form.record} initialToolId={form.toolId} initialCollectionId={form.collectionId} records={records} onSaved={recordId=>{
    const isFirstEntry=(form.kind==='library'&&!hasTools)||(form.kind==='collection'&&collections.length===0);
    if(tab==='library'&&!form.record&&isFirstEntry)firstSavedEntry.current=recordId;
    setForm(null);toast('계정에 저장했습니다.');refresh();
  }}/>}</Modal>}{deleteTarget&&<Modal title="기록 삭제" onClose={()=>setDeleteTarget(null)}><p style={{fontSize:13,marginBottom:20}}>‘{deleteTarget.payload.name||deleteTarget.payload.title||recordNames[deleteTarget.kind]}’ 기록을 삭제할까요? 이 작업은 되돌릴 수 없습니다.</p><div className="actions"><button className="button danger" onClick={remove} disabled={busy}>삭제하기</button><button className="button ghost" onClick={()=>setDeleteTarget(null)}>취소</button></div></Modal>}</>;}
