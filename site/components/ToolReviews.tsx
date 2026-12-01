'use client';
import Link from '@/components/Link';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {api,useApp} from './Provider';
import type {Tool} from '@/lib/catalog';
import {dateLabel,timestampDateLabel} from '@/lib/content';
import {enableProfileReviewReturn,profileReviewReturnFilters} from '@/lib/search-comparison-return';
import {ArrowRight,ChevronDown} from './Icons';
import {ratingAxes,ratingDescriptions,type RatingAxis,type Scores} from '@/lib/scoring';
import '@/app/tool-reviews.css';

export {ratingAxes} from '@/lib/scoring';
type ScoreState={key:string;status:'loading'|'success'|'error';scores:Scores|null;error:string};
type Options={toolId:string;tasks:string[];plans:string[]};

function revealFeatureEvidence(root:Document|HTMLElement){
  const target=root.querySelector<HTMLElement>('#features');
  const disclosure=target?.closest('details');
  if(disclosure)disclosure.open=true;
  return target;
}

function useReplacementLinkFocus(scope:string){
  const focusedScope=useRef<string|null>(null);
  return useCallback((link:HTMLAnchorElement|null)=>{
    if(!link)return;
    const doc=link.ownerDocument;
    // The compact empty state moves these same links to a different container.
    if(focusedScope.current===scope&&doc.activeElement===doc.body)link.focus({preventScroll:true});
    focusedScope.current=null;
    return ()=>{focusedScope.current=doc.activeElement===link?scope:null;};
  },[scope]);
}

export default function ToolReviews({tool,children,externalReadingLabel}:{tool:Tool;children?:ReactNode;externalReadingLabel?:string}){
  const owner=useApp().user?.draftOwner??null;
  const [filters,setFilters]=useState({task:'',plan:'',revision:0});
  const {task,plan,revision}=filters;
  const [state,setState]=useState<ScoreState>({key:'',status:'loading',scores:null,error:''});
  const [options,setOptions]=useState<Options>({toolId:tool.id,tasks:[],plans:[]});
  const readingJumpRef=useReplacementLinkFocus(tool.id);
  const relatedReviewsRef=useReplacementLinkFocus(JSON.stringify([tool.id,owner]));
  const reviewsRef=useRef<HTMLElement>(null);
  const returnHandled=useRef(false);
  const initialFiltersChecked=useRef(false);
  const requestKey=JSON.stringify([tool.id,task,plan,revision]);
  const requestPath='/api/scores?tool='+encodeURIComponent(tool.id)+'&task='+encodeURIComponent(task)+'&plan='+encodeURIComponent(plan);
  useEffect(()=>{
    if(typeof window==='undefined')return;
    const reveal=()=>{if(window.location.hash==='#features')revealFeatureEvidence(document)?.scrollIntoView({block:'start'});};
    reveal();
    window.addEventListener('hashchange',reveal);
    return()=>window.removeEventListener('hashchange',reveal);
  },[tool.id]);
  useEffect(()=>{
    let active=true;
    api<Scores>(requestPath).then(scores=>{
      if(!active)return;
      setOptions({toolId:tool.id,tasks:scores.tasks,plans:scores.plans});
      if(!initialFiltersChecked.current){
        initialFiltersChecked.current=true;
        const saved=revision===0&&profileReviewReturnFilters(tool.id,owner);
        if(saved){
          const task=scores.tasks.includes(saved.task)?saved.task:'';
          const plan=scores.plans.includes(saved.plan)?saved.plan:'';
          if(task||plan){
            setFilters({task,plan,revision:1});
            return;
          }
        }
      }
      setState({key:requestKey,status:'success',scores,error:''});
    }).catch(error=>{
      if(active)setState({key:requestKey,status:'error',scores:null,error:error instanceof Error?error.message:'평가를 불러오지 못했습니다. 다시 시도해주세요.'});
    });
    return()=>{active=false;};
  },[tool.id,owner,revision,requestKey,requestPath]);

  // A filter change renders before its effect starts. Only the matching request
  // may supply numbers, dates or errors during that render.
  const loading=state.key!==requestKey||state.status==='loading';
  useEffect(()=>{
    const section=reviewsRef.current;
    if(!section)return;
    if(!section.dispatchEvent(new Event('ais-profile-review-ready',{cancelable:true})))returnHandled.current=true;
    const dispose=enableProfileReviewReturn(section,!loading&&!returnHandled.current,owner,{tool:tool.id,task,plan});
    const controller=new AbortController();
    if(loading){
      const cancel=()=>{returnHandled.current=true;controller.abort();};
      for(const event of ['wheel','touchstart','pointerdown','keydown']){
        window.addEventListener(event,cancel,{capture:true,passive:true,signal:controller.signal});
      }
    }else returnHandled.current=true;
    return ()=>{controller.abort();dispose?.();};
  },[loading,owner,tool.id,task,plan]);
  const scores=!loading&&state.status==='success'?state.scores:null;
  const error=!loading&&state.status==='error'?state.error:'';
  const choices=options.toolId===tool.id?options:{tasks:[],plans:[]};
  const tasks=[...new Set([...choices.tasks,...(task?[task]:[])])];
  const plans=[...new Set([...choices.plans,...(plan?[plan]:[])])];
  const availableConditions=[tasks.length?'업무':'',plans.length?'플랜':''].filter(Boolean).join('·');
  const conditions=(task||'모든 업무')+' · '+(plan||'모든 플랜');
  const conditionLink=task||plan?conditions+' · 조건 변경':availableConditions?availableConditions+' 조건 변경':'후기 집계 조건 보기';
  const status=loading?conditions+' · 평가를 불러오고 있습니다.':error?conditions+' · 평가를 불러오지 못했습니다. 다시 불러오기를 눌러 재시도해주세요.':conditions+(scores?.sample?' · 집계 대상 후기 '+scores.sample+'건':' · 후기 0건');
  const hasResponses=scores&&Object.values(scores.axes).some(axis=>axis.count>0);
  const hasReviews=Boolean(scores?.recentReviews?.length);
  const firstReview=!loading&&!error&&scores?.sample===0&&!hasReviews&&!task&&!plan;
  const relatedReviews=<Link ref={relatedReviewsRef} className="text-link review-related" data-profile-review-link="related" href={'/community?tool='+tool.id}>{firstReview?<>관련 후기와 질문<span className="sr-only"> 보기</span></>:'관련 후기와 질문 보기'}<ArrowRight size={15} aria-hidden="true"/></Link>;
  const writeHref='/community?write=review&tool='+tool.id;
  const emptyMessage=scores?.sample?'표시할 최근 후기가 없습니다.':'선택한 조건에 맞는 후기가 없습니다.';

  return <div className="tool-reviews" onClick={event=>{
    if(event.target instanceof Element&&event.target.closest('a[href="#features"]'))revealFeatureEvidence(event.currentTarget);
  }}>
    <section className="service-scorecard" id="ratings" aria-labelledby="ratings-title">
      <div className="scorecard-heading"><span className="eyebrow">AIs 평가</span><Link className="text-link" href="/about">평가 기준<ArrowRight size={14}/></Link></div>
      <h2 id="ratings-title" className="sr-only">티어와 서브 점수</h2>
      <div className="service-tier">
        <div className="service-tier-display"><span>직접 평가 티어</span><strong>미평가</strong><span className="tier-pending">평가 등록 전</span></div>
        <div className="service-tier-context"><h3>직접 평가를 기다리고 있어요.</h3><p>검수된 직접 평가 결과가 등록되지 않았습니다. 평가 과제와 근거가 확인되면 티어를 공개합니다.</p><a className="text-link" href="#reviews">사용자 후기 살펴보기<ArrowRight size={14}/></a></div>
      </div>
      <div className="subscores-heading"><h3>사용자 후기 항목별 점수</h3><span>5점 만점 · 선택한 업무·플랜 기준</span></div>
      <div className="review-summary-axes" aria-busy={loading}>{Object.entries(ratingAxes).map(([key,label])=>{
        const axis=scores?.axes[key as RatingAxis],count=axis?.count||0;
        return <div className="review-summary-axis" key={key}><span>{label}</span><strong>{loading?'불러오는 중':error?'확인 불가':axis&&count>0?axis.value.toFixed(1)+' / 5':'미평가'}</strong><p>{scores?'응답 '+count+'건'+(count>0&&count<5?' · 소수 응답 평균':''):loading?'응답 확인 중':'다시 불러와 주세요'}</p></div>;
      })}</div>
      <div className="review-filter-bar" id="review-filters" role="group" tabIndex={-1}
        aria-labelledby="review-filter-title" aria-describedby="review-filter-description">
        <div className="review-filter-copy"><strong id="review-filter-title">후기 집계 조건</strong>
          <p id="review-filter-description">{scores&&!availableConditions?'등록된 업무·플랜 구분이 없어 전체 후기를 기준으로 표시합니다.':'업무·플랜 조건은 항목별 점수와 사용자 후기에 함께 적용됩니다.'}</p>
        </div>
        {(!scores||availableConditions)&&<div className="review-filters">
          <label>업무<select aria-label="평가 업무" disabled={!tasks.length} value={task} onChange={event=>{const value=event.target.value;setFilters(current=>({...current,task:value,revision:current.revision+1}));}}>
            <option value="">모든 업무</option>{tasks.map(value=><option key={value} value={value}>{value}</option>)}
          </select></label>
          <label>플랜<select aria-label="평가 플랜" disabled={!plans.length} value={plan} onChange={event=>{const value=event.target.value;setFilters(current=>({...current,plan:value,revision:current.revision+1}));}}>
            <option value="">모든 플랜</option>{plans.map(value=><option key={value} value={value}>{value}</option>)}
          </select></label>
        </div>}
      </div>
    <p className={'review-status'+(loading?' is-loading':'')} role="status" aria-live="polite" aria-atomic="true">{status}</p>
    <div className="review-results" aria-busy={loading}>
      {error?<div className="error review-error"><p>{error}</p><button type="button" className="button ghost small" onClick={()=>setFilters(current=>({...current,revision:current.revision+1}))}>다시 불러오기</button></div>:scores?<>
        {scores.sample>0&&<div className="review-sample-meta"><span>점수 입력 후기 {scores.ratedSample}건</span><span>후기 갱신일 {scores.latest?<time dateTime={scores.latest}>{timestampDateLabel(scores.latest)}</time>:'갱신 기록 없음'}</span></div>}
        {(!task||!plan)&&hasResponses&&<p className="review-context-note">선택하지 않은 업무·플랜에는 여러 사용 조건의 응답이 섞일 수 있습니다.</p>}
        {hasResponses?<details className="review-full-details"><summary>전체 항목 설명·점수 분포 보기</summary>
        <div className="score-grid">{Object.entries(ratingAxes).map(([key,label])=>{
          const id=key as RatingAxis;
          const axis=scores.axes[id],count=axis?.count||0,assessed=count>0;
          return <div className="review-axis" key={id}><div className="score-row">
            <span>{label}<small className="review-axis-count">응답 {count}건</small></span>
            {assessed&&axis?<div className="score-track" aria-hidden="true"><span style={{width:axis.value*20+'%'}}/></div>:<span/>}
            <div className="review-axis-result"><strong>{assessed&&axis?axis.value.toFixed(1)+' / 5':'미평가'}</strong>{assessed&&count<5&&<span className="review-axis-note">소수 응답 평균</span>}</div>
          </div><p className="review-axis-description">{ratingDescriptions[id]}</p>{assessed&&axis?.distribution&&<dl className="review-distribution" aria-label={label+' 응답 분포'}>{axis.distribution.map((amount,index)=><div key={index}><dt>{index+1}점</dt><dd>{amount}건</dd></div>)}</dl>}{assessed&&axis&&axis.fractionalCount>0&&<p className="review-axis-description">소수점 응답 {axis.fractionalCount}건 · 정수 점수 분포와 별도로 평균과 응답 수에 포함합니다.</p>}</div>;
        })}</div>
        <p className="review-method">항목 설명은 점수를 읽는 안내입니다. 작성 당시 같은 평가 기준이나 실험 조건을 적용했다는 뜻은 아닙니다.</p>
        </details>:null}
        {!hasResponses&&scores.sample>0&&<p className="review-context-note">이 조건의 후기에는 항목별 점수 응답이 아직 없습니다.</p>}
        {scores.sample>0&&<details className="review-evidence"><summary>집계 방식과 사용일 범위 확인</summary><p className="review-method">계정·도구별 최신 공개 후기 1건을 고른 뒤 업무·플랜 조건을 적용합니다. 후기에 점수가 없을 수 있으며 항목별 응답 수는 다를 수 있습니다. 무응답은 평균에서 제외합니다.</p><p className="review-method">소수 응답 표시는 1–4건 평균을 해석하는 안내이며, 5건 이상도 대표성이나 검증된 성능을 보장하지 않습니다.</p><p className="review-used-range">사용일 범위 {scores.usedAtRange?.earliest&&scores.usedAtRange?.latest?<><time dateTime={scores.usedAtRange.earliest}>{dateLabel(scores.usedAtRange.earliest)}</time> ~ <time dateTime={scores.usedAtRange.latest}>{dateLabel(scores.usedAtRange.latest)}</time></>:'기록 없음'} · 후기에 작성한 사용일 기준</p></details>}
      </>:null}
    </div>
    </section>
    {children}
    <section ref={reviewsRef} className="user-reviews-section" id="reviews" aria-labelledby="reviews-title">
      {/* eslint-disable-next-line @next/next/no-sync-scripts -- Record clicks before the following server-rendered link becomes interactive. */}
      <script src="/profile-review-entry.js" data-owner={owner||undefined}/>
      {firstReview?<div className="review-empty-compact review-first">
        <div className="review-first-heading">
          <h2 id="reviews-title">사용자 후기</h2>
          <Link className="button secondary review-write" href={writeHref}>첫 후기 작성<ArrowRight size={15} aria-hidden="true"/></Link>
        </div>
        <p className="review-first-note">아직 공개된 사용 후기가 없습니다.</p>
        <nav className="review-first-links" aria-label="후기 관련 자료">
          {externalReadingLabel&&<a ref={readingJumpRef} className="text-link profile-external-jump" href="#profile-external-title">{externalReadingLabel}<span className="sr-only"> 보기</span><ChevronDown size={14} aria-hidden="true"/></a>}
          {relatedReviews}
          <span className="user-reviews-context"><a className="text-link" href="#review-filters">
            {availableConditions?conditionLink:<><span className="sr-only">후기 </span>집계 조건<span className="sr-only"> 보기</span></>}<ArrowRight size={14} aria-hidden="true"/>
          </a></span>
        </nav>
      </div>:<>
      <div className="section-heading"><div><span className="eyebrow">사용자 경험</span><div className="profile-review-title">
        <h2 id="reviews-title">사용자 후기</h2>
        {externalReadingLabel&&<a ref={readingJumpRef} className="text-link profile-external-jump" href="#profile-external-title">{externalReadingLabel} 보기<ChevronDown size={14} aria-hidden="true"/></a>}
      </div></div>{(!scores||hasReviews)&&<Link href={writeHref} className="button secondary review-write">경험 작성<ArrowRight size={15}/></Link>}</div>
      <div className="user-reviews-context">{hasReviews&&<p>현재 점수 집계에 포함된 최근 후기입니다.</p>}<a className="text-link" href="#review-filters">{conditionLink}<ArrowRight size={14} aria-hidden="true"/></a></div>
      <div aria-busy={loading}>
        {loading?<p className="review-list-loading" role="status">선택한 조건의 후기를 불러오고 있습니다.</p>:error?<div className="review-empty"><h3>후기를 불러오지 못했습니다.</h3><p>위 평가 영역에서 다시 불러오기를 눌러주세요.</p><a className="text-link" href="#ratings">평가 영역으로<ArrowRight size={14}/></a></div>:scores?.recentReviews?.length?<>
          <p className="review-list-meta">집계 대상 {scores.sample}건 중 최근 갱신된 {scores.recentReviews.length}건 · 점수 없는 후기도 포함</p>
          <div className="user-review-grid">{scores.recentReviews.map(review=><article className="user-review-card" key={review.id}>
            <div className="user-review-author"><span className="review-avatar" aria-hidden="true">{Array.from(review.author||'사용자')[0]}</span><div><strong>{review.author||'사용자'}</strong><span>{review.affiliation==='maker'?'제작·운영 관계자':review.affiliation==='sponsored'?'제품·비용 지원받음':'사용 후기'}</span></div><span className="review-original-label">공개 원문</span></div>
            <h3><Link data-profile-review-link="title" href={'/community/'+review.id}>{review.title}</Link></h3>
            <p className="user-review-excerpt">{review.excerpt||'본문은 원문에서 확인할 수 있습니다.'}</p>
            <div className="user-review-tags"><span>{review.task||'업무 미확인'}</span><span>{review.plan||'플랜 미확인'}</span></div>
            <div className="user-review-ratings">{Object.entries(review.ratings).length?Object.entries(review.ratings).map(([key,value])=><span key={key}>{ratingAxes[key as RatingAxis]} <strong>{value} / 5</strong></span>):<span>항목별 점수 미입력</span>}</div>
            <div className="user-review-bottom"><p>사용일 {review.usedAt?<time dateTime={review.usedAt}>{dateLabel(review.usedAt)}</time>:'미확인'}<br/>후기 갱신일 <time dateTime={review.updatedAt}>{timestampDateLabel(review.updatedAt)}</time></p><Link className="text-link" data-profile-review-link="original" href={'/community/'+review.id} aria-label={review.title+' 원문 읽기'}>원문 읽기<ArrowRight size={16}/></Link></div>
          </article>)}</div>
        </>:<div className="review-empty review-empty-compact">
          <div className="review-empty-heading"><h3>{emptyMessage}</h3>
            <Link className="button secondary" href={writeHref}>후기 작성<ArrowRight size={15}/></Link>
          </div>
          <div className="review-empty-links"><a className="text-link" href="#features">공식 기능 확인<ArrowRight size={14}/></a>{relatedReviews}</div>
        </div>}
      </div>
      {(!scores||hasReviews)&&<div className="review-footer">{hasReviews&&<p>사용자가 작성한 경험이며, 검증된 성능 평가와 다릅니다.</p>}{relatedReviews}</div>}
      </>}
    </section>
  </div>;
}
