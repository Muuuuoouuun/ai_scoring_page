'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {ActivityCursor,WorkspaceActivityItem,WorkspaceActivityPage} from '@/lib/workspace-activity';
import {api} from './Provider';
import {enableWorkspaceActivityReturn,workspaceActivityReturn} from '@/lib/search-comparison-return';
import Link from './Link';
import {ArrowRight,FileText,MessageSquare} from './Icons';

const activityDate=new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Seoul'});

export default function WorkspaceActivity({owner}:{owner:string}){
  const list=useRef<HTMLUListElement>(null);
  const interrupted=useRef(false);
  const [items,setItems]=useState<WorkspaceActivityItem[]>([]);
  const [next,setNext]=useState<ActivityCursor|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const request=useRef<AbortController|null>(null);

  const load=useCallback(async(cursor:ActivityCursor|null)=>{
    request.current?.abort();
    const controller=new AbortController();
    request.current=controller;
    setLoading(true);
    setError('');
    try{
      const returning=cursor?undefined:workspaceActivityReturn(owner);
      const items:WorkspaceActivityItem[]=[];
      let after=cursor;
      do{
        const query=after?'?'+new URLSearchParams({before:after.created,id:after.id}):'';
        const data=await api<WorkspaceActivityPage>('/api/workspace/activity'+query,{signal:controller.signal});
        items.push(...data.items);
        after=data.next;
        // A cold Back may need the pages previously opened with “이전 활동 더 보기”.
        if(!returning||data.items.some(item=>new URL(item.href,location.href).href===returning.href))break;
      }while(!controller.signal.aborted&&after&&after.created>=returning.date);
      if(controller.signal.aborted)return;
      setItems(previous=>cursor?[...previous,...items]:items);
      setNext(after);
    }catch(e){
      if(!controller.signal.aborted)setError(e instanceof Error?e.message:'활동을 불러오지 못했습니다.');
    }finally{
      if(!controller.signal.aborted)setLoading(false);
    }
  },[owner]);
  useEffect(()=>{
    interrupted.current=false;
    void load(null);
    return ()=>request.current?.abort();
  },[load]);
  const hasItems=items.length>0;
  useEffect(()=>{
    if(hasItems||!workspaceActivityReturn(owner))return;
    const controller=new AbortController();
    function cancel(){interrupted.current=true;controller.abort();}
    for(const event of ['wheel','touchstart','pointerdown','keydown']){
      window.addEventListener(event,cancel,{capture:true,passive:true,signal:controller.signal});
    }
    return ()=>controller.abort();
  },[owner,hasItems]);
  useEffect(()=>{
    if(list.current)return enableWorkspaceActivityReturn(list.current,owner,!interrupted.current);
  },[owner,hasItems]);

  return <section className="workspace-activity" aria-labelledby="activity-heading">
    <div className="section-heading"><h2 id="activity-heading">내 활동</h2>
      <Link className="text-link" href="/community">커뮤니티로<ArrowRight size={15} aria-hidden="true"/></Link>
    </div>
    {items.length>0&&<p className="activity-order">최근 작성순</p>}
    {hasItems&&<ul className="activity-list" ref={list}>{items.map(item=>{
      const isReply=item.kind==='reply';
      const Icon=isReply?MessageSquare:FileText;
      return <li key={item.id} data-kind={item.kind}><Link href={item.href} data-activity-date={item.date}>
        <span className="activity-meta"><strong><Icon size={16} aria-hidden="true"/>{isReply?'내 댓글':'내 글'}</strong>
          <time dateTime={item.date}>{activityDate.format(new Date(item.date))}</time></span>
        <h3>{isReply?item.excerpt:item.title}</h3>
        <p>{isReply?<><span className="activity-parent-label">원글</span> {item.title}</>:item.excerpt}</p>
        <span className="activity-action">{isReply?'댓글 위치로':'원문 보기'}<ArrowRight size={14} aria-hidden="true"/></span>
      </Link></li>;
    })}</ul>}
    {loading&&<p className="loading" role="status">내 활동을 불러오고 있습니다.</p>}
    {error&&<div className="error" role="alert">{error} <button type="button" className="button ghost small" onClick={()=>void load(next)}>다시 불러오기</button></div>}
    {!loading&&!error&&!items.length&&<div className="workspace-activity-empty"><h3>아직 공개된 내 글이나 댓글이 없습니다.</h3><p>커뮤니티에서 관심 있는 주제에 첫 글이나 댓글을 남겨보세요.</p></div>}
    {!loading&&!error&&next&&<button type="button" className="button secondary" onClick={()=>void load(next)}>이전 활동 더 보기</button>}
  </section>;
}
