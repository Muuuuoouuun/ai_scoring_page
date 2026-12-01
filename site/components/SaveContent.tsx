'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useApp,api} from './Provider';
import {Bookmark,Check} from './Icons';
import {comparisonBookmarkKey} from '@/lib/saved-comparison';
import {documentFocus} from '@/lib/comparison-focus';

export default function SaveContent({type,target,title,focus,newsIssueId}:{type:string;target:string;title:string;focus?:typeof documentFocus.key;newsIssueId?:string}){
  const {user,signIn,toast}=useApp();
  const comparison=type==='comparison';
  const issueId=type==='news'?newsIssueId:undefined;
  const tracksStatus=comparison||Boolean(issueId);
  const bookmark=comparison?comparisonBookmarkKey(target,focus):type+':'+target+(issueId?'#'+issueId:'');
  const comparisonLabel=focus===documentFocus.key?'PDF 비교표':'비교표';
  const [status,setStatus]=useState<'ready'|'checking'|'saving'|'saved'>(user&&tracksStatus?'checking':'ready');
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
      toast(result.alreadyExists?'이미 저장한 콘텐츠입니다.':'저장한 콘텐츠에 추가했습니다.');
    }catch(error){
      if(version!==generation.current)return;
      setStatus('ready');
      toast((error as Error).message);
    }finally{
      if(version===generation.current)saving.current=false;
    }
  },[user,bookmark,type,target,title,focus,toast]);

  useEffect(()=>{
    async function refresh(){
      if(!user||!tracksStatus||saving.current)return;
      const version=++generation.current;
      setStatus('checking');
      try{
        const query=issueId?new URLSearchParams({news:target,issue:issueId}):new URLSearchParams({comparison:target});
        if(comparison&&focus)query.set('focus',focus);
        const result=await api<{saved:boolean}>('/api/workspace?'+query.toString(),{cache:'no-store'});
        if(version===generation.current)setStatus(result.saved?'saved':'ready');
      }catch{
        if(version===generation.current)setStatus('ready');
      }
    }
    function restored(event:PageTransitionEvent){if(event.persisted)void refresh();}
    let pending:string|null=null;
    if(user){
      try{pending=sessionStorage.getItem('ais-pending-content');}catch{/* Saved status can still be read from the account. */}
    }
    // Before issue-specific bookmarks, a guest save kept only its service key.
    const legacyNews=issueId&&pending==='news:'+target&&window.location.pathname.replace(/\/$/,'')==='/news/'+target
      &&(!window.location.hash||window.location.hash==='#'+issueId);
    if(user&&(pending===bookmark||legacyNews)){
      sessionStorage.removeItem('ais-pending-content');
      void save();
    }else if(tracksStatus&&user){
      void refresh();
    }else{
      setStatus('ready');
    }
    if(tracksStatus&&user){
      window.addEventListener('focus',refresh);
      window.addEventListener('pageshow',restored);
    }
    return ()=>{
      generation.current++;
      saving.current=false;
      window.removeEventListener('focus',refresh);
      window.removeEventListener('pageshow',restored);
    };
  },[user,tracksStatus,comparison,issueId,target,focus,bookmark,save]);

  function onClick(){
    if(!user){
      sessionStorage.setItem('ais-pending-content',bookmark);
      const restoreDocument=focus===documentFocus.key&&window.location.hash==='#'+focus;
      const hash=issueId&&window.location.hash?'#'+issueId:restoreDocument?window.location.hash:'';
      signIn(hash?window.location.pathname+window.location.search+hash:undefined);
      return;
    }
    void save();
  }
  const saved=Boolean(user)&&status==='saved';
  return <button className="button secondary small" onClick={onClick} disabled={status==='checking'||status==='saving'||(tracksStatus&&saved)}>
    {saved?<Check size={15}/>:<Bookmark size={15}/>} {comparison?comparisonLabel+(saved?' 저장됨':' 저장'):(saved?'저장됨':'저장')}
  </button>;
}
