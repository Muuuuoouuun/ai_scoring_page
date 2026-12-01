'use client';
import Link from '@/components/Link';
import {usePathname,useSearchParams} from 'next/navigation';
import Modal from './Modal';
import './community.css';
import './community-paper.css';
import {useState,useEffect,useId,useRef,useCallback} from 'react';
import InPageJump from './InPageJump';
import {catalog,findTool} from '@/lib/catalog';
import {seoulDateFromTimestamp,timestampDateLabel} from '@/lib/content';
import {readingForTool,readingLabel} from '@/lib/external-readings';
import {ToolLogo} from './ToolUI';
import {CommunityReading,defaultReadingTool,FeaturedReading,RelatedReading} from './CommunityReading';
import {communityLinks} from '@/lib/community-links';
import {feedKinds,postKinds} from '@/lib/community-filters';
import {enableCommunityFeedReturn} from '@/lib/search-comparison-return';
import {today} from '@/lib/billing';
import {api,useApp} from './Provider';
import {ratingAxes} from './ToolReviews';
import {communitySessionEvent,communityDraftKey,communityDraftReturn,communityReadingUrl,scopedCommunityDraftKey,prepareGuestDraftLogin,restoreCommunityDraft,resolveCommunityDraft,writeCommunityDraft,type CommunityDraft} from '@/lib/community-draft';
import {MessageSquare,ArrowRight,ThumbsUp,Flag,Edit,Trash2,ArrowUpRight,ChevronDown,RefreshCw,SlidersHorizontal} from './Icons';
import type {Post,CommunitySnapshot} from '@/lib/community-posts';
export type {Post} from '@/lib/community-posts';
export {postKinds};
type FormValues=CommunityDraft;
const publishedReplyKey='ais-community-published-reply';
type PostFormProps={
  initialKind?:string;
  requestedKind?:string;
  topic?:{question:string;task:string};
  toolId?:string;
  parentId?:string;
  parentTitle?:string;
  post?:Post;
  onDone:(id:string)=>void;
  onCancel:()=>void;
};

function draftReadingHref(context:Parameters<typeof communityDraftReturn>[0],params:URLSearchParams){
  const href=communityDraftReturn(context,params);
  const reading=params.get('reading');
  return !context.parentId&&reading&&reading!==defaultReadingTool&&readingForTool(reading)
    ?href+'&'+new URLSearchParams({reading}):href;
}

function revealFocusedControl(control:HTMLElement,area:Element=control){
  const bounds=control.getBoundingClientRect();
  const viewport=window.visualViewport;
  const top=viewport?.offsetTop??0;
  const bottom=top+(viewport?.height??window.innerHeight);
  const headerBottom=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0;
  if(bounds.top<Math.max(top,headerBottom)||bounds.bottom>bottom){
    area.scrollIntoView({block:'start',behavior:'instant'});
  }
}

function focusWritingField(container:HTMLElement|null){
  if(!container)return;
  const field=container.querySelector<HTMLElement>('[data-writing-start]');
  (container.closest('.community-composer')??container).scrollIntoView({block:'start'});
  if(field){
    field.focus({preventScroll:true});
    revealFocusedControl(field,field.closest('.field')??field);
  }
  return field;
}

export function PostForm({initialKind='discussion',requestedKind,topic,toolId='',parentId,parentTitle,post,onDone,onCancel}:PostFormProps){
  const formRef=useRef<HTMLFormElement>(null);
  const submitting=useRef(false);
  const {user,signIn}=useApp();
  const contextKey=communityDraftKey({postId:post?.id,parentId,toolId});
  const owner=user?.draftOwner??null;
  const draftKey=scopedCommunityDraftKey(contextKey,owner);
  const [handoff,setHandoff]=useState<ReturnType<typeof restoreCommunityDraft>|null>(null);
  const incoming=handoff?.incoming;
  const keepDraftButton=useRef<HTMLButtonElement>(null);
  const edited=useRef(false);
  const [transferFailed,setTransferFailed]=useState(false);
  const initial:FormValues=post?{
    kind:post.kind,toolId:post.tool_id||'',author:post.author,title:post.title,body:post.body,
    task:post.task||'',plan:post.plan||'',usedAt:post.used_at||'',affiliation:post.affiliation,ratings:post.ratings||{},
  }:{
    kind:parentId?'reply':initialKind,toolId,author:user?.name||'',title:parentId?'답글':'',body:'',
    task:topic?.task||'',plan:'',usedAt:today(),affiliation:'none',ratings:{},
  };
  const [v,setV]=useState(initial),[ready,setReady]=useState(false),[draftSaved,setDraftSaved]=useState(true);
  const [showReviewContext,setShowReviewContext]=useState(false);
  const contextId=useId();
  const [consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const loginReturn=useCallback((usedAt:string)=>{
    const destination=draftReadingHref({parentId,toolId,kind:v.kind},new URLSearchParams(location.search));
    const returnTo=prepareGuestDraftLogin(()=>sessionStorage,contextKey,{...v,usedAt},destination);
    if(!returnTo){
      setDraftSaved(false);
      setError('초안을 임시 보관하지 못했습니다. 내용을 복사해 보관한 뒤 다시 시도해주세요.');
    }else if(parentId){
      // Back from a cancelled sign-in should reopen an inline reply, too.
      const previous=new URL(location.href);
      if(previous.searchParams.get('write')!=='reply'){
        previous.searchParams.set('write','reply');
        previous.searchParams.delete('resumeDraft');
        previous.hash='community-composer';
        history.replaceState(history.state,'',previous);
      }
    }
    return returnTo;
  },[parentId,toolId,contextKey,v]);
  const continueGuestReply=Boolean(!user&&parentId&&ready&&v.body.trim());
  useEffect(()=>{
    if(!continueGuestReply||!parentId)return;
    const link=document.getElementById('site-guest-signin');
    if(!(link instanceof HTMLAnchorElement))return;
    const original=link.getAttribute('href');
    const destination=communityDraftReturn({parentId},new URLSearchParams(location.search));
    const publicHref='/signin-with-chatgpt?return_to='+encodeURIComponent(destination);
    link.setAttribute('href',publicHref);
    const continueInThisTab=(event:MouseEvent)=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      // Only an explicit same-tab click hands the guest draft to the account signing in.
      const returnTo=loginReturn(v.usedAt);
      if(!returnTo){event.preventDefault();return;}
      const href='/signin-with-chatgpt?return_to='+encodeURIComponent(returnTo);
      link.setAttribute('href',href);
      setTimeout(()=>{if(link.getAttribute('href')===href)link.setAttribute('href',publicHref);},0);
    };
    link.addEventListener('click',continueInThisTab);
    return ()=>{
      link.removeEventListener('click',continueInThisTab);
      if(original!==null)link.setAttribute('href',original);
    };
  },[continueGuestReply,parentId,loginReturn,v.usedAt]);
  useEffect(()=>{
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    // Tool changes mount the draft for that tool while the same select stays active.
    if(previous?.matches('#community-feed-filters select'))return;
    const mountedForm=formRef.current;
    const field=focusWritingField(mountedForm);
    const alignment=new AbortController();
    if(field&&location.hash==='#community-composer'){
      const stop=()=>alignment.abort();
      for(const event of ['keydown','pointerdown','wheel','hashchange','popstate','pagehide']){
        window.addEventListener(event,stop,{capture:true,passive:true,signal:alignment.signal});
      }
      // A direct fragment can scroll again as the document and its fonts finish loading.
      const afterLoad=()=>void document.fonts.ready.then(()=>requestAnimationFrame(()=>{
        if(!alignment.signal.aborted&&document.activeElement===field){
          revealFocusedControl(field,field.closest('.field')??field);
        }
        stop();
      }));
      if(document.readyState==='complete')afterLoad();
      else window.addEventListener('load',afterLoad,{once:true,signal:alignment.signal});
    }
    return ()=>{
      alignment.abort();
      if(previous?.isConnected&&(document.activeElement===document.body||mountedForm?.contains(document.activeElement))){
        previous.focus({preventScroll:true});
      }
    };
  },[]);
  useEffect(()=>{
    let reloading=false;
    const hide=()=>{if(formRef.current)formRef.current.style.display='none';};
    const revalidate=()=>{
      if(reloading)return;
      reloading=true;
      hide();
      location.reload();
    };
    const suspend=(event:PageTransitionEvent)=>{if(owner&&event.persisted)hide();};
    const resume=(event:PageTransitionEvent)=>{if(owner&&event.persisted)revalidate();};
    window.addEventListener(communitySessionEvent,revalidate);
    window.addEventListener('pagehide',suspend);
    window.addEventListener('pageshow',resume);
    return ()=>{
      window.removeEventListener(communitySessionEvent,revalidate);
      window.removeEventListener('pagehide',suspend);
      window.removeEventListener('pageshow',resume);
    };
  },[owner]);
  function restoreValues(saved:Partial<CommunityDraft>){
    setV({...initial,...saved,
      author:saved.author||initial.author,
      toolId:parentId?toolId:saved.toolId??initial.toolId,
      kind:parentId?'reply':requestedKind||((saved.kind==='reply'?initial.kind:saved.kind)||initial.kind),
    });
  }
  useEffect(()=>{
    if(!post){
      const url=new URL(location.href);
      const token=url.searchParams.get('resumeDraft');
      const result=restoreCommunityDraft(()=>sessionStorage,contextKey,owner,token);
      if(result.saved)restoreValues(result.saved);
      setHandoff(result);
      setTransferFailed(result.transferFailed);
      if(result.storageUnavailable)setDraftSaved(false);
      if(result.transferFailed)setError('로그인 직전 초안을 불러오지 못했습니다. 이 탭을 새로고침해 다시 시도해주세요.');
      if(token&&owner&&!result.transferFailed){
        url.searchParams.delete('resumeDraft');
        history.replaceState(history.state,'',url);
      }
    }
    setReady(true);
  },[draftKey]);
  useEffect(()=>{
    if(edited.current&&ready&&!post&&!incoming&&!transferFailed&&!handoff?.storageUnavailable)setDraftSaved(writeCommunityDraft(()=>sessionStorage,draftKey,v));
  },[v,ready,draftKey,incoming,transferFailed,handoff?.storageUnavailable]);
  function field<K extends keyof FormValues>(key:K,value:FormValues[K]){
    edited.current=true;
    setV(prev=>({...prev,[key]:value}));
  }
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!ready||incoming||transferFailed||submitting.current)return;
    setError('');
    const submitted=new FormData(e.currentTarget);
    const usedAt=submitted.has('usedAt')?String(submitted.get('usedAt')):v.usedAt;
    if(!user){
      const returnTo=loginReturn(usedAt);
      if(returnTo)signIn(returnTo);
      return;
    }
    submitting.current=true;
    setBusy(true);
    try{
      const p=await api<{id:string}>('/api/community',{method:'POST',body:JSON.stringify({
        ...v,usedAt,id:post?.id,parentId:post?post.parent_id||undefined:parentId,
        ratings:v.kind==='review'?v.ratings:undefined,publicConsent:consent,
      })});
      try{if(!post&&!handoff?.storageUnavailable)sessionStorage.removeItem(draftKey);}catch{}
      onDone(p.id);
    }catch(e){
      submitting.current=false;
      setBusy(false);
      setError((e as Error).message);
    }
  }

  function draftExcerpt(draft:Partial<CommunityDraft>){
    const text=(draft.kind==='reply'?draft.body:draft.title?.trim()||draft.body)||draft.task||draft.plan||'제목 없음';
    return text.length>72?text.slice(0,72)+'…':text;
  }
  function chooseDraft(useIncoming:boolean){
    if(!handoff?.incomingId)return;
    const result=resolveCommunityDraft(()=>sessionStorage,draftKey,handoff.incomingId,useIncoming);
    if(!result){
      setError('초안을 보관하지 못했습니다. 잠시 후 다시 시도해주세요.');
      return;
    }
    if(result.saved)restoreValues(result.saved);
    setHandoff(result);
    setError('');
    requestAnimationFrame(()=>{
      if(result.incoming)keepDraftButton.current?.focus();
      else focusWritingField(formRef.current);
    });
  }

  const formTitle=post?'글 수정':parentId?'답글 작성':v.kind==='review'?'사용 후기 쓰기':'경험 나누기';
  const bodyLabel=parentId?'답글 내용':v.kind==='feature'?'확인한 내용과 공식 출처':'내용';
  const placeholder=parentId?'내 경험이나 의견을 들려주세요.':v.kind==='feature'?'공식 문서 주소, 사용 플랜, 확인일과 함께 남겨주세요.':v.kind==='discussion'?'원문 링크와 핵심 내용, 실무에서 유용한 점을 함께 남겨주세요.':'무엇을 했고, 어떤 점이 도움이 되었거나 아쉬웠나요?';
  const guestReview=v.kind==='review'&&!user;
  const reviewTool=guestReview&&v.toolId?findTool(v.toolId):undefined;
  const ratingCount=Object.keys(v.ratings).length;
  return <form ref={formRef} aria-label={formTitle} className="panel community-form" onSubmit={submit} onKeyDown={event=>{
    if(event.key==='Escape'&&!event.defaultPrevented&&!event.nativeEvent.isComposing&&!busy){
      event.preventDefault();
      onCancel();
    }
  }}>
    <div className="section-heading"><h2>{formTitle}</h2><button type="button" className="button ghost small" disabled={busy} onClick={onCancel}>닫기</button></div>
    <noscript><p>글을 쓰려면 자바스크립트를 켜고 새로고침해 주세요. 초안 저장과 게시에 필요합니다.</p>
      <Link className="community-inline-action" href={parentId?'/community/'+encodeURIComponent(parentId):'/community'}>{parentId?'원글 읽기':'전체 글 보기'}</Link></noscript>
    {transferFailed?<div role="alert" className="error">{error} <button className="button ghost small" type="button" onClick={()=>location.reload()}>다시 불러오기</button></div>
    :incoming?<div>
      <p>이 계정에 작성 중인 초안이 있습니다. 어떤 초안을 이어 쓸까요?</p>
      {handoff.pendingCount>1&&<p role="status">가져온 초안 {handoff.pendingCount}개 중 먼저 쓴 초안부터 선택해 주세요.</p>}
      <p className="note">계정 초안 · {draftExcerpt(v)}</p>
      <p className="note">{handoff.pendingCount>1?'먼저 가져온 초안':'로그인 직전 초안'} · {draftExcerpt(incoming)}</p>
      <div className="actions">
        <button ref={keepDraftButton} autoFocus type="button" className="button secondary small" onClick={()=>chooseDraft(false)}>계정의 초안 유지</button>
        <button type="button" className="button ghost small" onClick={()=>chooseDraft(true)}>{handoff.pendingCount>1?'이 초안으로 교체':'로그인 직전 초안으로 교체'}</button>
      </div>
      {error&&<p role="alert">{error}</p>}
    </div>:<>
    {!user&&<p className="community-login-note">{guestReview?'로그인 후 이 탭에서 이어 쓸 수 있어요.':'작성 후 로그인하면 이 탭에서 초안이 이어집니다.'}</p>}
    {parentId&&parentTitle&&<p className="community-reply-context" id="community-reply-context"><MessageSquare size={16} aria-hidden="true"/>{parentTitle}</p>}
    {!parentId&&<label className="field">제목 *<input required data-writing-start maxLength={160} value={v.title} onChange={e=>field('title',e.target.value)} placeholder={topic?.question||(v.kind==='feature'?'확인한 기능 또는 수정이 필요한 정보':'어떤 경험을 나누고 싶으세요?')}/></label>}
    <div className="field community-body-field">
      <label htmlFor="community-post-body">{bodyLabel} *</label>
      <textarea id="community-post-body" data-writing-start={parentId?true:undefined} aria-describedby={(parentId&&parentTitle?'community-reply-context ':'')+'community-draft-hint'} rows={parentId||guestReview?4:6} required maxLength={6000} value={v.body} onChange={e=>field('body',e.target.value)} placeholder={placeholder}/>
      <small id="community-draft-hint"><span>{v.body.length}/6000</span>{post?'수정 내용은 저장해야 반영됩니다.':draftSaved?'초안을 이 탭에 임시 보관합니다.':'임시 보관이 불가능합니다. 페이지를 떠나기 전에 내용을 복사해주세요.'}</small>
    </div>
    {!parentId&&<div className={guestReview?'community-draft-context':undefined}>
      {guestReview&&<button type="button" className="community-context-toggle" aria-expanded={showReviewContext} aria-controls={contextId} onClick={()=>setShowReviewContext(open=>!open)}>
        {reviewTool&&<span aria-hidden="true"><ToolLogo tool={reviewTool} size={28}/></span>}
        <span className="community-context-copy">
          <strong>{reviewTool?.name||'관련 도구 선택'}</strong>
          <small>업무·요금제·사용일 (필수)</small>
        </span>
        <ChevronDown size={16} aria-hidden="true"/>
      </button>}
      <div id={contextId} hidden={guestReview&&!showReviewContext}>
        <div className="form-grid">
          <label className="field">글 종류<select value={v.kind} disabled={!!post} onChange={e=>{
            if(e.target.value==='review')setShowReviewContext(true);
            field('kind',e.target.value);
          }}>
            {Object.entries(postKinds).filter(([id])=>id!=='reply').map(([id,label])=><option value={id} key={id}>{label}</option>)}
          </select></label>
          <label className="field">관련 도구{v.kind==='review'?' *':''}<select value={v.toolId} disabled={!!post} required={v.kind==='review'} onChange={e=>field('toolId',e.target.value)}>
            <option value="">도구 선택</option>{catalog.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select></label>
        </div>
        {v.kind==='review'&&<>
          <div className="form-grid">
            <label className="field">사용 업무 *<input required maxLength={100} value={v.task} onChange={e=>field('task',e.target.value)} placeholder="예: 보고서 작성"/></label>
            <label className="field">사용 요금제 *<input required maxLength={100} value={v.plan} onChange={e=>field('plan',e.target.value)} placeholder="예: 무료, Pro"/></label>
            <label className="field">사용일 *<input type="date" name="usedAt" required max={today()} value={v.usedAt} onInput={e=>field('usedAt',e.currentTarget.value)} onChange={e=>field('usedAt',e.target.value)}/></label>
          </div>
          <details className="community-review-options">
            <summary>항목별 평가 <span>{ratingCount?ratingCount+'개 입력':'선택'}</span><ChevronDown size={16} aria-hidden="true"/></summary>
            <p>직접 확인한 항목만 평가해 주세요.</p>
            <div className="form-grid">{Object.entries(ratingAxes).map(([id,label])=>
              <label className="field" key={id}>{label}
                <select value={v.ratings[id]||''} onChange={e=>{
                  const next={...v.ratings};
                  if(e.target.value)next[id]=Number(e.target.value);else delete next[id];
                  field('ratings',next);
                }}><option value="">미평가</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} / 5</option>)}</select>
              </label>
            )}</div>
          </details>
        </>}
      </div>
    </div>}
    <div className="community-publish">
      {user&&<div className="form-grid">
        <label className="field">공개 닉네임 *<input required value={v.author} maxLength={40} onChange={e=>field('author',e.target.value)} autoComplete="nickname"/></label>
        <label className="field">관련 관계<select value={v.affiliation} onChange={e=>field('affiliation',e.target.value)}>
          <option value="none">이해관계 없음</option><option value="maker">제작·운영 관계자</option><option value="sponsored">제품·비용 지원받음</option>
        </select></label>
      </div>}
      <p className={guestReview?'community-draft-privacy':'note'}>{guestReview?'공개할 글에는 개인정보나 회사 기밀을 담지 마세요.':'이 글은 공개됩니다. 연락처·회사 기밀·개인정보를 포함하지 마세요. 사용자 경험은 공식 기능 안내와 구분해 표시합니다.'}</p>
      {user&&<label className="check-label"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required/>닉네임과 작성 내용이 공개되는 것을 확인했습니다.</label>}
      {error&&<div className="error" role="alert">{error}</div>}
      <button type="submit" className="button primary" formNoValidate={!user} disabled={!ready||busy}>{busy?'저장 중':user?post?'수정 저장':'게시하기':'로그인하고 계속 쓰기'}<ArrowRight size={15}/></button>
    </div>
    </>}
  </form>;
}

function GuestPostActions({post,compact,helpful,report}:{post:Post;compact:boolean;helpful:React.ReactNode;report:React.ReactNode}){
  const path=usePathname()||'/community';
  const search=useSearchParams();
  const params=new URLSearchParams(search?.toString());
  if(post.parent_id)params.set('reply',post.id);
  const query=params.toString();
  const returnTo=path+(query?'?'+query:'');
  function loginLink(action:'helpful'|'report',label:React.ReactNode){
    const id='community-'+action+'-'+post.id;
    return <a id={id} className="button ghost small" href={'/signin-with-chatgpt?return_to='+encodeURIComponent(returnTo+'#'+id)} target="_top"><span className="sr-only">로그인 후 </span>{label}</a>;
  }
  return <div className="post-controls">{loginLink('helpful',helpful)}{!compact&&loginLink('report',report)}</div>;
}

export function PostControls({post,onChange,onEdit,compact=false}:{post:Post;onChange:(focusId?:string)=>void;onEdit?:(trigger:HTMLButtonElement)=>void;compact?:boolean}){
  const {user,signIn,toast}=useApp(),[report,setReport]=useState(false),[deleting,setDeleting]=useState(false),[reason,setReason]=useState(''),[busy,setBusy]=useState(false);
  const helpfulId='community-helpful-'+post.id;
  const reportId='community-report-'+post.id;
  function cancelReport(){
    document.getElementById(reportId)?.focus();
    setReport(false);
  }
  async function action(type:'helpful'|'report'|'delete'){
    if(!user){signIn();return;}
    const focusedHelpful=type==='helpful'&&document.activeElement?.id===helpfulId;
    setBusy(true);
    try{
      if(type==='delete')await api('/api/community',{method:'DELETE',body:JSON.stringify({id:post.id})});
      else await api('/api/community/actions',{method:'POST',body:JSON.stringify({action:type,postId:post.id,reason})});
      toast(type==='report'?'신고를 접수했습니다.':type==='delete'?'글을 삭제했습니다.':'도움 표시를 변경했습니다.');
      setReport(false);
      setDeleting(false);
      onChange(focusedHelpful&&(document.activeElement===document.body||document.activeElement?.id===helpfulId)?helpfulId:undefined);
    }catch(e){toast((e as Error).message);}
    finally{setBusy(false);}
  }
  const helpfulLabel=<><ThumbsUp size={14} aria-hidden="true"/>도움 됐어요{post.helpful?' '+post.helpful:compact?'':' 0'}
    {compact&&<span className="sr-only"> · {post.title}</span>}</>;
  const reportLabel=<><Flag size={14} aria-hidden="true"/>신고</>;
  if(!user)return <GuestPostActions post={post} compact={compact} helpful={helpfulLabel} report={reportLabel}/>;
  return <><div className="post-controls">
    <button id={helpfulId} className="button ghost small" disabled={busy} onClick={()=>action('helpful')}>{helpfulLabel}</button>
    {!compact&&<button id={reportId} aria-expanded={report} className="button ghost small" onClick={()=>setReport(!report)}>{reportLabel}</button>}{!compact&&post.mine&&<>{onEdit&&<button className="button ghost small" onClick={event=>onEdit(event.currentTarget)}><Edit size={14}/>수정</button>}<button className="button ghost small" disabled={busy} onClick={()=>setDeleting(true)}><Trash2 size={14}/>삭제</button></>}</div>{deleting&&<Modal title="글 삭제" onClose={()=>setDeleting(false)}><p style={{marginBottom:20}}>이 글의 내용과 평점을 삭제합니다. 다른 사람이 남긴 답글은 유지됩니다.</p><div className="actions"><button className="button danger" disabled={busy} onClick={()=>action('delete')}>삭제하기</button><button className="button ghost" disabled={busy} onClick={()=>setDeleting(false)}>취소</button></div></Modal>}{report&&<form className="panel" style={{marginTop:15}} onSubmit={e=>{e.preventDefault();void action('report');}}><label className="field">신고 이유<input required minLength={5} maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)} placeholder="개인정보, 광고, 허위 정보 등"/></label><div className="actions"><button className="button secondary small" disabled={busy}>신고 접수</button><button type="button" className="button ghost small" onClick={cancelReport}>취소</button></div></form>}</>;}
function SharedSources({body,editorial=false}:{body:string;editorial?:boolean}){
  const links=communityLinks(body);
  if(!links.length)return null;
  return <nav className="community-sources" aria-label={editorial?'편집부가 참고한 공식 문서':'작성자가 공유한 참고 링크'}>
    <span className="metadata">{editorial?'공식 문서':'공유한 출처 · 사용자 제공'}</span>
    {links.map(link=><a key={link.url} href={link.url} target="_blank" rel={editorial?'noopener noreferrer':'noopener noreferrer nofollow ugc'}>
      {link.host}<ArrowRight size={14} aria-hidden="true"/>
    </a>)}
  </nav>;
}

function PostAvatar({post}:{post:Post}){
  return <span className={'community-avatar'+(post.editorial?' editorial-avatar':'')} aria-hidden="true">
    {post.editorial ? <>AI<i>s</i></> : Array.from(post.author.trim())[0] || '익'}
  </span>;
}
function PostAuthor({post,feedKind}:{post:Post;feedKind?:string}){
  return <div className="community-author">
    <PostAvatar post={post}/>
    <div>
      {feedKind?<span className="community-member-signature" id={'community-row-type-'+post.id}>
        <span className="community-row-kind">{feedKind}</span><span aria-hidden="true"> · </span><strong>{post.author}</strong>
      </span>:<strong>{post.author}</strong>}
      <span className="metadata"><time dateTime={post.created_at}>{timestampDateLabel(post.created_at)}</time>{post.updated_at!==post.created_at?' · 수정됨':''}{post.mine?' · 내 글':''}</span>
    </div>
  </div>;
}
function PostDisclosure({post}:{post:Post}){
  return post.affiliation==='none'?null:<span className="badge yellow">{post.affiliation==='maker'?'제작·운영 관계자':'제품·비용 지원받음'}</span>;
}
function PostTags({post}:{post:Post}){
  return <div className="community-tags"><span className={'badge '+(post.editorial?'editorial-tag':post.kind==='feature'?'yellow':'gray')}>{post.editorial&&post.kind==='discussion'?'AIs 토론 주제':postKinds[post.kind]}{post.kind==='feature'?' · 미검수':''}</span>{post.tool_id&&<Link className="community-tool-tag" href={'/tools/'+post.tool_id}>{findTool(post.tool_id)?.name||post.tool_id}</Link>}<PostDisclosure post={post}/></div>;
}
function feedInvitation(posts:Post[]|null,kind:string,filtered:boolean){
  if(!posts)return '도구를 쓰며 궁금했던 점이나 직접 써 본 경험을 나눠 보세요.';
  if(!posts.length)return filtered?'선택한 조건에 맞는 첫 글을 남겨 보세요.':'궁금했던 기능이나 도구를 써 본 경험을 첫 글로 남겨 보세요.';
  const editorial=posts.filter(post=>post.editorial);
  if(editorial.length===posts.length){
    const subject=posts.every(post=>post.kind==='discussion')?'편집부가 연 토론':'편집부가 남긴 글';
    if(posts.every(post=>post.replies===0))return `${subject} ${posts.length}개에 첫 답글을 남겨 보세요.`;
    return `${subject}을 읽고 내 경험을 답글로 들려주세요.`;
  }
  if(editorial.length)return '편집부와 회원이 남긴 글을 읽고 내 경험을 답글로 들려주세요.';
  if(kind==='question')return '회원이 남긴 질문에 도구를 써 보며 알게 된 점을 들려주세요.';
  if(kind==='review')return '회원의 사용 후기를 읽고 비슷한 일을 해 본 경험을 나눠 보세요.';
  return '회원이 남긴 글을 읽고 내 경험을 답글로 들려주세요.';
}

function CommunityIntro({invitation,writeHref,onWrite}:{invitation:string;writeHref:string;onWrite:(trigger:HTMLAnchorElement)=>void}) {
  return <header className="community-intro">
      <div className="community-kicker"><MessageSquare size={15} strokeWidth={2.25} aria-hidden="true"/>커뮤니티</div>
      <h1><mark>도구</mark> 토론과 후기<i>.</i></h1>
      <p>{invitation}</p>
      <Link href={writeHref} className="community-ink-button" id="community-feed-write" onClick={event=>{
        if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        onWrite(event.currentTarget);
      }}>
        <Edit size={16} aria-hidden="true"/>글 쓰기
      </Link>
  </header>;
}

function feedPreview(post:Post){
  if(!post.editorial)return {title:post.title,body:post.body};
  const paragraphs=post.body.split(/\n\s*\n/).map(text=>text.trim()).filter(text=>text&&!text.startsWith('https://'));
  const invitation=paragraphs.slice().reverse().find(text=>text.includes('?'));
  return {title:post.title,body:invitation||paragraphs[0]||''};
}

function hasMatchingEditorialBylines(posts:Post[]){
  if(posts.length<2)return false;
  const first=posts[0];
  const day=seoulDateFromTimestamp(first.created_at);
  return Boolean(day)&&posts.every(post=>post.editorial&&post.kind==='discussion'&&post.affiliation==='none'
    &&post.author===first.author&&seoulDateFromTimestamp(post.created_at)===day);
}

function FeedPost({post,first,compactByline,onRefresh}:{post:Post;first:boolean;compactByline:boolean;onRefresh:(focusId?:string)=>void}){
  const tool=post.tool_id?findTool(post.tool_id):null;
  const thread='/community/'+post.id;
  const {title,body:preview}=feedPreview(post);
  const kindLabel=postKinds[post.kind]||'글';
  const memberKind=post.kind==='discussion'?'회원이 공유한 글':'회원 '+kindLabel;
  const excerpt=preview.length>240?preview.slice(0,240)+'…':preview;
  const toolLink=tool&&<Link className="community-associated-tool" href={'/tools/'+tool.id} aria-label={tool.name+' 도구 보기'}>
    <ToolLogo tool={tool} size={28}/><span>{tool.name}</span>
  </Link>;
  const replyLink=<Link className="button ghost small community-replies-link" data-compose={post.replies===0||undefined}
    data-invitation={first&&post.replies===0||undefined} href={thread+(post.replies?'#replies':'?write=reply#community-composer')}>
    <span className="community-reply-label"><MessageSquare size={16} aria-hidden="true"/>
      {post.replies?'답글 '+post.replies:<span><span className={first?undefined:'sr-only'}>첫 </span>답글 쓰기</span>}
    </span>
    <span className="sr-only"> · {title}</span>
  </Link>;

  const actions=<div className="community-feed-actions">
    {post.editorial&&replyLink}
    <PostControls compact post={post} onChange={onRefresh}/>
    {!post.editorial&&<>
      {replyLink}
      <Link className="community-read-link" href={thread} aria-label={post.title+' 읽기'}><ArrowRight size={18}/></Link>
    </>}
  </div>;
  return <article className={'community-feed-post'+(post.editorial?' community-editorial-question':'')}>
    {!post.editorial&&<div className="community-byline">
      <PostAuthor post={post} feedKind={memberKind+(post.kind==='feature'?' · 미검수':'')}/>{toolLink}
      {post.affiliation!=='none'&&<div className="community-tags"><PostDisclosure post={post}/></div>}
    </div>}
    <div className="community-feed-content">
      <Link className="community-post-link" href={thread} aria-describedby={'community-row-type-'+post.id}>
        <h3>{title}</h3>{!post.editorial&&<p>{excerpt}</p>}
      </Link>
      {post.editorial&&<>
        {!compactByline&&<div className="community-question-meta">
          <span className="community-question-byline">
            <span className="community-question-author">
              <PostAvatar post={post}/><span id={'community-row-type-'+post.id}><strong>{post.author}</strong><span className="community-row-kind">{post.kind==='discussion'?'가 연 토론':' · '+kindLabel}</span></span>
            </span>
            <span aria-hidden="true">·</span><time dateTime={post.created_at}>{timestampDateLabel(post.created_at)}</time>
          </span>
          {toolLink}<PostDisclosure post={post}/>
        </div>}
        {excerpt&&<p className="community-question-summary">{excerpt}</p>}
      </>}
      {!post.editorial&&<SharedSources body={post.body}/>}
      {post.kind==='review'&&post.task&&<p className="community-review-meta">{post.task} · {post.plan}</p>}
      {compactByline?<div className="community-editorial-footer">
        <div className="community-question-meta">
          {toolLink}
          <span className="community-editorial-signature" id={'community-row-type-'+post.id}>
            <strong>{post.author}</strong><span aria-hidden="true">·</span><span>토론</span>
            <span aria-hidden="true">·</span><time dateTime={post.created_at}>{timestampDateLabel(post.created_at).replaceAll(' ','')}</time>
          </span>
        </div>
        {actions}
      </div>:actions}
    </div>
  </article>;
}

const topics = [
  {id:'notion-board',toolId:'notion',task:'업무 보드 관리',question:'업무 보드에서 어떤 속성을 가장 자주 보나요?'},
  {id:'notebooklm-sources',toolId:'notebooklm',task:'자료 요약과 출처 확인',question:'요약이 의심스러울 때 원문을 어떻게 대조하나요?'},
] as const;

function FeedTopics(){
  return <section className="community-topics" aria-labelledby="community-topics-title">
    <h3 id="community-topics-title">AIs 토론 주제</h3>
    <div className="community-topic-list">{topics.map(topic=>{
      const tool=findTool(topic.toolId);
      if(!tool)return null;
      const search=new URLSearchParams({write:'review',tool:tool.id,topic:topic.id});
      return <Link className="community-topic" key={topic.id} href={'/community?'+search}>
        <ToolLogo tool={tool} size={32}/>
        <span><small>{tool.name}</small><strong>{topic.question}</strong></span>
        <span className="community-topic-action">경험 쓰기<ArrowUpRight size={15} aria-hidden="true"/></span>
      </Link>;
    })}</div>
  </section>;
}

const emptyPrompts:Record<string,{title:string;action:string;help:string}>={
  review:{title:'아직 회원 후기가 없어요.',action:'사용 후기 쓰기',help:'어떤 업무에 썼는지, 도움이 된 점과 아쉬웠던 점을 들려주세요.'},
  question:{title:'아직 등록된 질문이 없어요.',action:'질문 쓰기',help:'궁금한 기능이나 사용 중 막힌 부분을 물어보세요.'},
  discussion:{title:'아직 토론이나 공유 글이 없어요.',action:'토론·공유 글 쓰기',help:'함께 이야기하고 싶은 주제나 써 보며 알게 된 방법을 나눠주세요.'},
  feature:{title:'아직 제안된 기능이 없어요.',action:'기능 제안하기',help:'추가할 기능과 확인할 수 있는 공식 출처를 알려주세요.'},
};
function FeedEmpty({kind,toolId,sort,reading,discussionHref,onWrite}:{kind:string;toolId:string;sort:string;reading:string;discussionHref?:string;onWrite:(kind:string,trigger:HTMLAnchorElement)=>void}){
  const tool=findTool(toolId);
  const composeKind=kind||(tool?'review':'question');
  const prompt=emptyPrompts[composeKind];
  const draftHref=draftReadingHref({toolId,kind:composeKind},new URLSearchParams({kind,sort,reading}))+'#community-composer';
  return <div className="community-blank">
    {tool?<span className="community-empty-mark" aria-hidden="true"><ToolLogo tool={tool} size={38}/></span>:<MessageSquare size={23} strokeWidth={1.4} aria-hidden="true"/>}
    <div><h3>{kind?prompt.title:'아직 공개된 글이 없어요.'}</h3>
      <p>{prompt.help}</p>
      <div className="community-empty-actions">
        <Link id="community-empty-write" href={draftHref} className="button primary" onClick={event=>{
          if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
          event.preventDefault();
          history.replaceState(history.state,'',draftHref);
          onWrite(composeKind,event.currentTarget);
        }}>{prompt.action}<ArrowRight size={15} aria-hidden="true"/></Link>
        {discussionHref?<Link href={discussionHref} data-discussion-alternate="" className="community-inline-action">토론·공유 보기</Link>
          :(toolId||kind)&&<Link href={reading===defaultReadingTool?'/community':'/community?'+new URLSearchParams({reading})} className="community-inline-action">전체 글 보기</Link>}
      </div>
    </div>
  </div>;
}

export default function Community({tool='',initialKind='',initialSort='newest',initialReading='',write='',threadId,replyId,topicId,initialData}:{tool?:string;initialKind?:string;initialSort?:string;initialReading?:string;write?:string;threadId?:string;replyId?:string;topicId?:string;initialData?:CommunitySnapshot|null}){
  const {user,toast}=useApp();
  const owner=user?.draftOwner??null;
  const threadScope=threadId?JSON.stringify([threadId,replyId,owner]):null;
  const [loadedThreadScope,setLoadedThreadScope]=useState(initialData?threadScope:null);
  const [posts,setPosts]=useState<Post[]>(initialData?.posts??[]),[parent,setParent]=useState<Post|null>(initialData?.parent??null),[kind,setKind]=useState(initialKind),[selectedTool,setSelectedTool]=useState(tool),[sort,setSort]=useState(initialSort),[showForm,setShowForm]=useState(!!write),[edit,setEdit]=useState<Post|undefined>(),[error,setError]=useState(''),[loading,setLoading]=useState(!initialData),[version,setVersion]=useState(0);
  const composerRef=useRef<HTMLDivElement>(null);
  const composerTrigger=useRef<HTMLElement|null>(null);
  const serverSnapshot=useRef(initialData?{tool,threadScope,kind:initialKind,sort:initialSort}:null);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [filtersReady,setFiltersReady]=useState(false);
  const [readingTool,setReadingTool]=useState(()=>readingForTool(initialReading)?.toolId||defaultReadingTool);
  const feedRef=useRef<HTMLElement>(null);
  useEffect(()=>{
    if(feedRef.current)return enableCommunityFeedReturn(feedRef.current,owner);
  },[threadId,owner]);
  useEffect(()=>{
    if(threadId)return;
    function restoreReading(){
      const reading=new URLSearchParams(location.search).get('reading')||'';
      setReadingTool(readingForTool(reading)?.toolId||defaultReadingTool);
    }
    window.addEventListener('popstate',restoreReading);
    window.addEventListener('pageshow',restoreReading);
    return ()=>{
      window.removeEventListener('popstate',restoreReading);
      window.removeEventListener('pageshow',restoreReading);
    };
  },[threadId]);
  const filterToggle=useRef<HTMLAnchorElement>(null);
  const allKindsLink=useRef<HTMLAnchorElement>(null);
  const returnToEmpty=useRef(false);
  const topic=topics.find(item=>item.id===topicId&&item.toolId===selectedTool&&write==='review');
  const [requestedKind,setRequestedKind]=useState<string|undefined>(feedKinds.some(([id])=>id===write)&&write?write:undefined);
  const [composerKind,setComposerKind]=useState(feedKinds.some(([id])=>id===write)?write:'discussion');
  const refresh=()=>setVersion(v=>v+1);
  const pendingActionFocus=useRef<string|undefined>(undefined);
  function refreshAfterAction(focusId?:string){
    pendingActionFocus.current=focusId;
    refresh();
  }
  function compose(trigger:HTMLElement,post?:Post,templateKind?:string){
    composerTrigger.current=trigger;
    if(showForm && edit?.id===post?.id){
      focusWritingField(composerRef.current);
    }
    setRequestedKind(templateKind);
    setComposerKind(templateKind||kind||'discussion');
    setEdit(post);
    setShowForm(true);
  }
  function closeCompose(){
    composerTrigger.current=null;
    setShowForm(false);
    setEdit(undefined);
    const url=communityReadingUrl(location.href);
    if(url.href!==location.href){
      history.replaceState(history.state,'',url);
    }
  }
  function cancelCompose(){
    const trigger=composerTrigger.current;
    const fallback=returnToEmpty.current?'community-empty-write':threadId?'community-reply-start':'community-feed-write';
    closeCompose();
    returnToEmpty.current=false;
    requestAnimationFrame(()=>{
      const target=trigger?.isConnected?trigger:document.getElementById(fallback);
      if(target){
        target.focus({preventScroll:true});
        revealFocusedControl(target);
      }
    });
  }
  useEffect(()=>{
    const snapshot=serverSnapshot.current;
    if(snapshot&&snapshot.threadScope===threadScope&&snapshot.tool===selectedTool&&snapshot.kind===kind&&snapshot.sort===sort&&!version)return;
    serverSnapshot.current=null;
    let alive=true;setLoading(true);setError('');
    const query=threadId?new URLSearchParams({parent:threadId}):new URLSearchParams({tool:selectedTool,kind,sort});
    if(threadId&&replyId)query.set('reply',replyId);
    Promise.all([api<{posts:Post[]}>('/api/community?'+query),threadId?api<{posts:Post[]}>('/api/community?'+new URLSearchParams({id:threadId})):Promise.resolve(null)])
      .then(([d,p])=>{
        if(!alive)return;
        setPosts(d.posts);
        if(p){setParent(p.posts[0]||null);setLoadedThreadScope(threadScope);}
      })
      .catch(e=>{if(alive)setError(e.message);}).finally(()=>{if(alive)setLoading(false);});
    return()=>{alive=false;};
  },[threadId,replyId,threadScope,selectedTool,kind,sort,version]);
  const restoredAnchor=useRef('');
  useEffect(()=>{
    if(loading)return;
    const requested=pendingActionFocus.current;
    const id=requested??location.hash.slice(1);
    const action=id.startsWith('community-helpful-')||id.startsWith('community-report-');
    const reply=threadId&&(id==='replies'||(replyId&&id==='reply-'+encodeURIComponent(replyId)));
    if(!action&&!reply)return;
    const key=location.pathname+'#'+id;
    if(!requested&&restoredAnchor.current===key)return;
    pendingActionFocus.current=undefined;
    const element=document.getElementById(id);
    if(!element)return;
    if(!requested)restoredAnchor.current=key;
    const linkedReply=replyId&&id==='reply-'+encodeURIComponent(replyId);
    if(linkedReply){
      try{
        if(sessionStorage.getItem(publishedReplyKey)===replyId){
          sessionStorage.removeItem(publishedReplyKey);
          if(posts.some(post=>post.id===replyId&&post.mine))toast('답글을 게시했습니다.');
        }
      }catch{}
    }
    if(action||linkedReply){
      if(document.activeElement!==document.body&&document.activeElement!==element)return;
      element.focus({preventScroll:true});
    }
    element.scrollIntoView({block:action?'center':'start'});
  },[threadId,replyId,posts,loading,toast]);
  function finishPost(id:string){
    closeCompose();
    if(!edit&&threadId){
      const reply=encodeURIComponent(id);
      try{sessionStorage.setItem(publishedReplyKey,id);}catch{}
      location.assign('/community/'+encodeURIComponent(threadId)+'?reply='+reply+'#reply-'+reply);
    }else if(!edit){
      location.assign('/community/'+encodeURIComponent(id));
    }else{
      refresh();
    }
  }
  const editedPost=edit?.parent_id?posts.find(post=>post.id===edit.id):parent;
  const canShowForm=showForm&&(!threadId||!!parent)&&(!edit||(editedPost?.mine&&editedPost.id===edit.id));
  const form=canShowForm&&<div ref={composerRef} className="community-composer" id="community-composer"><PostForm key={JSON.stringify([user?.draftOwner,edit?.id,threadId,selectedTool])} initialKind={composerKind||'discussion'} requestedKind={requestedKind} topic={topic} toolId={edit?.tool_id||selectedTool||parent?.tool_id||''} parentId={edit?edit.parent_id||undefined:threadId} parentTitle={parent?.title} post={edit} onCancel={cancelCompose} onDone={finishPost}/></div>;
  if(!threadId){
    const feedReady=!loading&&!error;
    const editorialFeed=feedReady&&posts.length>0&&posts.every(post=>post.editorial);
    const compactByline=editorialFeed&&hasMatchingEditorialBylines(posts);
    const memberReviewFeed=feedReady&&kind==='review'&&posts.every(post=>post.kind==='review'&&!post.editorial);
    const selectedKindLabel=kind&&feedKinds.find(([id])=>id===kind)?.[1];
    const editorialDiscussions=editorialFeed&&posts.every(post=>post.kind==='discussion');
    const feedTitle=editorialDiscussions?'열린 토론':kind==='review'&&!memberReviewFeed?postKinds.review:selectedKindLabel||'커뮤니티 글';
    const featuredToolId=selectedTool||readingTool;
    const featuredReading=readingForTool(featuredToolId);
    const detailFilters=[selectedTool&&(findTool(selectedTool)?.name||selectedTool),sort==='popular'&&'도움순'].filter(Boolean);
    const activeFilters=[selectedKindLabel,...detailFilters].filter(Boolean);
    function filterHref(nextKind:string,nextTool:string,nextSort:string,search:string,hash=''){
      const params=new URLSearchParams(search);
      for(const [key,value] of [['tool',nextTool],['kind',nextKind],['sort',nextSort==='popular'?nextSort:'']]){
        if(value)params.set(key,value);
        else params.delete(key);
      }
      const query=params.toString();
      return '/community'+(query?'?'+query:'')+hash;
    }
    function selectFilters(nextKind:string,nextTool:string,nextSort:string){
      setKind(nextKind);
      setSelectedTool(nextTool);
      setSort(nextSort);
      history.replaceState(history.state,'',filterHref(nextKind,nextTool,nextSort,location.search,location.hash));
    }
    function clearFilters(){
      selectFilters('','','newest');
      const target=detailFilters.length&&filterToggle.current?.offsetWidth?filterToggle.current:allKindsLink.current;
      target?.focus({preventScroll:true});
    }
    function applyFilterForm(form:HTMLFormElement){
      const data=new FormData(form);
      const nextTool=String(data.get('tool')||'');
      const nextSort=data.get('sort')==='popular'?'popular':'newest';
      if(nextTool!==selectedTool||nextSort!==sort)selectFilters(kind,nextTool,nextSort);
    }
    const readingFirst=Boolean(featuredReading)&&editorialFeed&&!kind&&!selectedTool&&!showForm;
    const feedRows=posts.map((post,index)=><FeedPost key={post.id} post={post} first={index===0} compactByline={compactByline} onRefresh={refreshAfterAction}/>);
    function selectReading(id:string){
      const url=new URL(location.href);
      if(showForm)url.searchParams.set('write',composerKind);
      if(id===defaultReadingTool)url.searchParams.delete('reading');
      else url.searchParams.set('reading',id);
      history.replaceState(history.state,'',url);
      setReadingTool(id);
    }
    const composeParams=new URLSearchParams();
    if(showForm){
      composeParams.set('write',composerKind);
      if(topicId)composeParams.set('topic',topicId);
    }
    if(readingTool!==defaultReadingTool)composeParams.set('reading',readingTool);
    const readingFormParams=new URLSearchParams(composeParams);
    readingFormParams.delete('reading');
    if(kind)readingFormParams.set('kind',kind);
    if(sort==='popular')readingFormParams.set('sort',sort);
    const featured=featuredReading&&<FeaturedReading key="reading" reading={featuredReading} onSelect={selectedTool?undefined:selectReading}
      params={readingFormParams} compact={readingFirst} initiallyExpanded={Boolean(readingForTool(initialReading))}/>;
    const feed=<section ref={feedRef} className="community-list-pane" key="feed" aria-labelledby="community-feed-title">
          <div className="community-feed-heading">
            <h2 id="community-feed-title" tabIndex={-1}>{feedTitle}
              {(editorialFeed||memberReviewFeed)&&<span className="community-visible-count" title={'현재 표시된 글 '+posts.length+'건'}>
                <span className="sr-only"> </span>{posts.length}{memberReviewFeed?'건':<span className="sr-only">건</span>}
              </span>}
            </h2>
            {!readingFirst&&!selectedTool&&featuredReading&&<InPageJump className="community-reading-jump" href="#community-external-title">
              <span className="community-reading-jump-label">{readingLabel(featuredReading)}<ArrowRight size={14} aria-hidden="true"/></span>
              <span className="community-reading-jump-credit">
                <span className="community-reading-author"><span className="sr-only">필자 </span>{featuredReading.author}</span>
                {featuredReading.author!==featuredReading.outlet&&<span className="community-reading-outlet"> · <span className="sr-only">매체 </span>{featuredReading.outlet}</span>}
              </span>
            </InPageJump>}
            <a ref={filterToggle} className="community-filter-toggle" href="#community-feed-filters"
              role={filtersReady?'button':undefined} aria-expanded={filtersReady?filtersOpen:undefined} aria-controls="community-feed-filters"
              onKeyDown={event=>{
                if(filtersReady&&event.key===' '){event.preventDefault();if(!event.repeat)event.currentTarget.click();}
              }}
              onClick={event=>{
                if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
                event.preventDefault();
                if(filtersOpen&&location.hash==='#community-feed-filters')history.replaceState(history.state,'',location.pathname+location.search);
                setFiltersOpen(!filtersOpen);
              }}>
              <SlidersHorizontal size={15} aria-hidden="true"/>필터{detailFilters.length>0&&<span>{detailFilters.length}</span>}
            </a>
          </div>
          <div className="community-index-toolbar">
            <div className="community-kind-tabs" role="group" aria-label="글 종류">
              {feedKinds.map(([id,label])=><Link key={id} ref={id?undefined:allKindsLink}
                href={filterHref(id,selectedTool,sort,composeParams.toString())} aria-current={kind===id?'page':undefined}
                onClick={event=>{
                  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
                  event.preventDefault();
                  selectFilters(id,selectedTool,sort);
                }}>{label}</Link>)}
            </div>
            <form id="community-feed-filters" className="community-selects-group" data-expanded={filtersOpen}
              method="get" action="/community#community-feed-title" autoComplete="off" tabIndex={-1}
              aria-label="커뮤니티 글 필터"
              ref={form=>{
                if(!form||form.hasAttribute('data-enhanced'))return;
                const active=document.activeElement;
                const focused=form.contains(active);
                if(focused||location.hash==='#community-feed-filters')setFiltersOpen(true);
                if(active?.matches('.community-filter-apply,.community-filter-close'))form.querySelector('select')?.focus({preventScroll:true});
                applyFilterForm(form);
                form.setAttribute('data-enhanced','');
                setFiltersReady(true);
              }}
              onSubmit={event=>{event.preventDefault();applyFilterForm(event.currentTarget);}}>
              {Array.from(composeParams,([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
              {kind&&<input type="hidden" name="kind" value={kind}/>}
              <div className="community-select-wrap">
                <select name="tool" autoComplete="off" aria-label="커뮤니티 관련 도구" value={selectedTool} onChange={e=>selectFilters(kind,e.target.value,sort)}>
                  <option value="">모든 도구</option>
                  {catalog.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                </select><ChevronDown size={14} aria-hidden="true"/>
              </div>
              <div className="community-select-wrap community-sort-select">
                <select name="sort" autoComplete="off" aria-label="글 정렬" value={sort} onChange={e=>selectFilters(kind,selectedTool,e.target.value)}>
                  <option value="newest">최신순</option><option value="popular">도움순</option>
                </select><ChevronDown size={13} aria-hidden="true"/>
              </div>
              <button type="submit" className="community-filter-apply">적용</button>
              <a href="#community-feed-title" className="community-filter-close">닫기</a>
            </form>
          </div>
          {activeFilters.length>0&&<div className="community-filter-summary">
            <span><span className="sr-only">선택한 조건 </span>{activeFilters.join(' · ')}</span>
            <a href={filterHref('','','newest',composeParams.toString(),'#community-feed-title')} onClick={event=>{
              if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
              event.preventDefault();clearFilters();
            }}>초기화</a>
          </div>}
          {form}
          <p role="status" className="sr-only">{loading?'글을 불러오고 있습니다.':error?'글을 불러오지 못했습니다.':posts.length+'개 글을 표시합니다.'}</p>
          {loading?<div className="community-list-status">글을 불러오는 중입니다.</div>
            :error?<div className="community-blank"><RefreshCw size={22} aria-hidden="true"/><div><h3 role="alert">커뮤니티 글을 불러오지 못했어요.</h3><p>잠시 후 다시 시도해 주세요.</p><button type="button" className="community-inline-action" onClick={refresh}>다시 시도<ArrowRight size={15}/></button></div></div>
            :posts.length?<div className="community-feed">{feedRows}</div>
            :!showForm&&<FeedEmpty kind={kind} toolId={selectedTool} sort={sort} reading={readingTool}
              discussionHref={kind==='question'?filterHref('discussion',selectedTool,sort,composeParams.toString(),'#community-feed-title'):undefined}
              onWrite={(template,trigger)=>{returnToEmpty.current=true;compose(trigger,undefined,template);}}/>}
          {!showForm&&!loading&&!error&&!selectedTool&&!kind&&posts.length<3&&!posts.some(post=>post.editorial)&&<FeedTopics/>}
      </section>;
    return <div className="community-shell community-index" data-editorial-feed={readingFirst||undefined}>
      <CommunityIntro invitation={feedInvitation(loading||error?null:posts,kind,!!(kind||selectedTool))}
        writeHref={draftReadingHref({toolId:selectedTool,kind},new URLSearchParams({kind,sort,reading:readingTool}))+'#community-composer'}
        onWrite={trigger=>compose(trigger)}/>
      {readingFirst?[featured,feed]:[feed,featured]}
      <CommunityReading toolId={selectedTool} featuredToolId={featuredToolId}/>
    </div>;
  }
  const replyCount=Math.max(parent?.replies??0,posts.length);
  const hasReplies=replyCount>0;
  // Keep the mounted editor during a refresh of the same authenticated thread.
  const showThread=loadedThreadScope===threadScope;
  const replyParams=new URLSearchParams({write:'reply'});
  if(replyId)replyParams.set('reply',replyId);
  const replyHref='/community/'+encodeURIComponent(threadId)+'?'+replyParams+'#community-composer';
  function openReply(event:React.MouseEvent<HTMLAnchorElement>){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    compose(event.currentTarget);
  }
  return <div className="community-shell community-detail">
    <div className="breadcrumb"><Link href="/community">커뮤니티</Link><span>/</span><span>이야기와 답글</span></div>
    {error&&<div className="error" role="alert">{error}<button className="button ghost small" onClick={refresh}>다시 시도</button></div>}
    <p className="sr-only" role="status">{loading?'글을 불러오고 있습니다.':error?'글을 불러오지 못했습니다.':posts.length+'개 답글을 표시합니다.'}</p>
    {!showThread&&!error&&<p className="loading">글을 불러오고 있습니다.</p>}
    {showThread&&<>
      {parent?<>
        <article className="community-thread"><PostAuthor post={parent}/><PostTags post={parent}/><h1>{parent.title}</h1>
          {parent.kind==='feature'&&<p className="note">사용자 제안 · 검수 전 정보입니다.</p>}
          {parent.kind==='review'&&<div className="community-review-context"><span>{parent.task} · {parent.plan} · 사용일 {parent.used_at}</span><div className="community-tags">{Object.entries(parent.ratings||{}).map(([key,value])=><span key={key} className="badge">{ratingAxes[key as keyof typeof ratingAxes]} {value}/5</span>)}</div></div>}
          <div className="post-body community-full-body">{parent.editorial?parent.body.split('\n').filter(line=>!line.startsWith('https://')).join('\n').trim():parent.body}</div>
          <SharedSources body={parent.body} editorial={parent.editorial}/>
          <div className="community-thread-actions">
            <PostControls post={parent} onChange={refreshAfterAction} onEdit={trigger=>compose(trigger,parent)}/>
            {(hasReplies||!canShowForm)&&<Link href={replyHref} id={hasReplies?undefined:'community-reply-start'} className="button primary small community-thread-reply" onClick={openReply}>
              <MessageSquare size={16} aria-hidden="true"/>{hasReplies?'답글 쓰기':'첫 답글 쓰기'}
            </Link>}
          </div>
        </article>
        <section className="community-replies" id="replies" aria-label="답글">
          <div className="community-replies-heading">
            <h2>답글 <span>{replyCount}</span></h2>
            {hasReplies&&<span className="metadata">{replyCount>posts.length?(replyId?'선택한 댓글 포함 ':'최근 ')+posts.length+'개 · 작성 순':'작성 순'}</span>}
          </div>
          {form}
          {hasReplies&&!canShowForm&&<Link href={replyHref} id="community-reply-start" className="community-compose-prompt community-reply-prompt" onClick={openReply}><span className="community-avatar" aria-hidden="true">{Array.from(user?.name||'나')[0]}</span><span>경험이나 생각을 답글로 남겨보세요.</span><MessageSquare size={18}/></Link>}
          {!hasReplies&&!canShowForm&&<p className="community-empty-replies">아직 등록된 답글이 없어요.</p>}
          <div className="community-reply-list">{posts.map(p=><article id={'reply-'+p.id} className="community-reply" tabIndex={-1} key={p.id}><PostAuthor post={p}/><div className="community-reply-content">{p.affiliation!=='none'&&<span className="badge yellow">{p.affiliation==='maker'?'제작·운영 관계자':'제품·비용 지원받음'}</span>}<div className="post-body community-full-body">{p.body}</div><SharedSources body={p.body}/><PostControls post={p} onChange={refreshAfterAction} onEdit={trigger=>compose(trigger,p)}/></div></article>)}</div>
        </section>
        {parent.editorial&&parent.tool_id&&<RelatedReading toolId={parent.tool_id}/>}
      </>:<><div className="empty"><h3>삭제되었거나 공개되지 않은 글입니다.</h3><Link className="text-link" href="/community">목록으로</Link></div>{posts.length>0&&<section className="community-replies" aria-label="남아 있는 답글"><div className="community-replies-heading"><h2>남아 있는 답글 <span>{posts.length}</span></h2></div><div className="community-reply-list">{posts.map(p=><article id={'reply-'+p.id} className="community-reply" tabIndex={-1} key={p.id}><PostAuthor post={p}/><div className="community-reply-content"><div className="post-body community-full-body">{p.body}</div><SharedSources body={p.body}/><PostControls post={p} onChange={refreshAfterAction}/></div></article>)}</div></section>}</>}
    </>}
    <p className="note community-guidelines">사용자가 작성한 경험은 검증된 성능 평가와 다릅니다. 평가 집계는 계정·도구별 최신 후기 1건만 반영합니다. 광고·개인정보·권리 침해는 신고해주세요.</p>
  </div>;
}
