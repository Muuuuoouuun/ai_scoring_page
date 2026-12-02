'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useApp,api} from './Provider';
import {Bookmark,Check} from './Icons';
import {comparisonBookmarkKey} from '@/lib/saved-comparison';
import {documentFocus} from '@/lib/comparison-focus';

export default function SaveContent({type,target,title,focus,newsIssueId,archiveAnchor,legacyAnchor}:{type:string;target:string;title:string;focus?:typeof documentFocus.key;newsIssueId?:string;archiveAnchor?:string;legacyAnchor?:string}){
  const {user,signIn,toast}=useApp();
  const comparison=type==='comparison';
  const issueId=type==='news'?newsIssueId:undefined;
  const tracksStatus=comparison||Boolean(issueId);
  const bookmark=comparison?comparisonBookmarkKey(target,focus):type+':'+target+(issueId?'#'+issueId:'');
  const pendingKey=archiveAnchor?'news:'+target+'#'+archiveAnchor:bookmark;
  const comparisonLabel=focus===documentFocus.key?'PDF 비교표':'비교표';
  const [status,setStatus]=useState<'ready'|'checking'|'saving'|'saved'>(user&&tracksStatus?'checking':'ready');
  const button=useRef<HTMLButtonElement>(null);
  const generation=useRef(0);
  const saving=useRef(false);

  const save=useCallback(async()=>{
    if(!user||saving.current)return;
    saving.current=true;
    const version=++generation.current;
    setStatus('saving');
    try{
      const result=await api<{alreadyExists?:boolean}>('/api/workspace',{
        method:'POST',
        body:JSON.stringify({action:'save',ifAbsent:true,kind:'saved',target:bookmark,payload:{type,target,title,focus}}),
      });
      if(version!==generation.current)return;
      setStatus('saved');
      if(issueId)window.dispatchEvent(new CustomEvent('ais-news-saved',{detail:{bookmark,owner:user.draftOwner,button:button.current}}));
      toast(result.alreadyExists?'이미 저장한 콘텐츠입니다.':'저장한 콘텐츠에 추가했습니다.');
    }catch(error){
      if(version!==generation.current)return;
      setStatus('ready');
      toast((error as Error).message);
    }finally{
      if(version===generation.current)saving.current=false;
    }
  },[user,bookmark,type,target,title,focus,issueId,toast]);

  useEffect(()=>{
    const control=button.current;
    let checked=false;
    function inView(){
      if(!archiveAnchor||control===document.activeElement)return true;
      const rect=control?.getBoundingClientRect();
      return Boolean(rect&&rect.top<innerHeight+64&&rect.bottom>=-64);
    }
    async function refresh(){
      if(!user||!tracksStatus||saving.current||checked)return;
      checked=true;
      const version=++generation.current;
      setStatus('checking');
      try{
        const query=issueId?new URLSearchParams({news:target,issue:issueId}):new URLSearchParams({comparison:target});
        if(comparison&&focus)query.set('focus',focus);
        const result=await api<{saved:boolean}>('/api/workspace?'+query.toString(),{cache:'no-store'});
        if(version===generation.current)setStatus(result.saved?'saved':'ready');
      }catch{
        if(version===generation.current){checked=false;setStatus('ready');}
      }
    }
    function refocus(){checked=false;if(inView())void refresh();}
    function restored(event:PageTransitionEvent){if(event.persisted)refocus();}
    function savedElsewhere(event:Event){
      const detail=(event as CustomEvent).detail;
      if(!user||detail?.owner!==user.draftOwner||detail.bookmark!==bookmark||detail.button===control)return;
      generation.current++;
      saving.current=false;
      checked=true;
      setStatus('saved');
    }
    let pending:string|null=null;
    if(user){
      try{pending=sessionStorage.getItem('ais-pending-content');}catch{/* Saved status can still be read from the account. */}
    }
    // Before issue-specific bookmarks, a guest save kept only its service key.
    const hash=window.location.hash.slice(1);
    const ownAnchor=archiveAnchor||issueId;
    const legacyNews=issueId&&pending==='news:'+target&&window.location.pathname.replace(/\/$/,'')==='/news/'+target
      &&(!hash?!archiveAnchor:hash===ownAnchor||Boolean(legacyAnchor&&hash===legacyAnchor));
    let observer:IntersectionObserver|undefined;
    if(user&&(pending===pendingKey||legacyNews)){
      sessionStorage.removeItem('ais-pending-content');
      void save();
    }else if(tracksStatus&&user){
      setStatus('checking');
      if(inView())void refresh();
    }else{
      setStatus('ready');
    }
    if(tracksStatus&&user){
      if(archiveAnchor&&control){
        control.addEventListener('focus',refresh);
        if(typeof IntersectionObserver!=='undefined'){
          observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))void refresh();},{rootMargin:'64px 0px'});
          observer.observe(control);
        }
      }
      if(issueId)window.addEventListener('ais-news-saved',savedElsewhere);
      window.addEventListener('focus',refocus);
      window.addEventListener('pageshow',restored);
    }
    return ()=>{
      generation.current++;
      saving.current=false;
      observer?.disconnect();
      control?.removeEventListener('focus',refresh);
      window.removeEventListener('ais-news-saved',savedElsewhere);
      window.removeEventListener('focus',refocus);
      window.removeEventListener('pageshow',restored);
    };
  },[user,tracksStatus,comparison,issueId,target,focus,bookmark,pendingKey,archiveAnchor,legacyAnchor,save]);

  function onClick(){
    if(!user){
      sessionStorage.setItem('ais-pending-content',pendingKey);
      const restoreDocument=focus===documentFocus.key&&window.location.hash==='#'+focus;
      const hash=archiveAnchor?'#'+archiveAnchor:issueId&&window.location.hash?'#'+issueId:restoreDocument?window.location.hash:'';
      signIn(hash?window.location.pathname+window.location.search+hash:undefined);
      return;
    }
    if(status!=='saved'||!tracksStatus)void save();
  }
  const saved=Boolean(user)&&status==='saved';
  const archiveChecking=Boolean(archiveAnchor&&user&&status==='checking');
  const label=saved?'저장됨':archiveChecking?'저장 확인 중':'저장';
  return <button ref={button} className="button secondary small" onClick={onClick}
    aria-label={archiveAnchor?title+' '+label:undefined} aria-busy={archiveChecking||undefined}
    disabled={!archiveAnchor&&(status==='checking'||status==='saving'||(tracksStatus&&saved))}
    aria-disabled={archiveAnchor&&(saved||status==='saving')||undefined}>
    {saved?<Check size={15}/>:<Bookmark size={15}/>} {comparison?comparisonLabel+(saved?' 저장됨':' 저장'):label}
  </button>;
}
