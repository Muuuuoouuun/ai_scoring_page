'use client';
import Link from '@/components/Link';
import {useCallback,useEffect,useRef,useState} from 'react';
import {type Tool,categories,kindLabels} from '@/lib/catalog';
import {comparableMonthlyPrice,formatUsd,getToolPricing} from '@/lib/tool-pricing';
import {toolGenres,genreLabels} from '@/lib/tool-genres';
import {useApp,api} from './Provider';
import {ArrowUpRight,Plus,Check,Bookmark} from './Icons';
export function ToolLogo({tool,size=42,priority=false}:{
  tool:Pick<Tool,'id'|'name'|'logo'|'logoNote'>;size?:number;priority?:boolean;
}){
  return <img className="tool-logo" src={'/api/logos/'+tool.id+'?v='+encodeURIComponent(tool.logo)}
    alt={tool.logoNote||tool.name+' 로고'} width={size} height={size}
    loading={priority?'eager':'lazy'} fetchPriority={priority?'high':undefined} decoding="async"/>;
}
export function CompareButton({tool,compact=false}:{tool:Pick<Tool,'id'|'name'>;compact?:boolean}){const {compare,toggleCompare}=useApp();const selected=compare.includes(tool.id);return <button type="button" className={'button compare-button '+(selected?'selected':'ghost')+(compact?' small':'')} onClick={()=>toggleCompare(tool.id)} aria-pressed={selected} aria-label={tool.name+' 비교 목록에 담기'}><span className="compare-button-icon" key={selected?'selected':'available'} aria-hidden="true">{selected?<Check size={16}/>:<Plus size={16}/>}</span>{compact?(selected?'담김':'비교'):(selected?'비교에 담김':'비교')}</button>;}
const pendingSaveKey='ais-pending-save';
const currentPage=()=>window.location.pathname+window.location.search+window.location.hash;

function focusSaveButton(button:HTMLButtonElement|null){
  if(!button)return;
  const panel=button.closest<HTMLElement>('[popover]');
  if(panel&&!button.getClientRects().length){
    const opener=document.querySelector<HTMLButtonElement>('button[popovertarget="'+CSS.escape(panel.id)+'"]');
    if(opener){
      const centerOpener=()=>opener.scrollIntoView({block:'center',behavior:'instant'});
      // The browser can finish scrolling to a URL fragment while the sheet is open.
      function onToggle(event:Event){
        if((event as ToggleEvent).newState!=='closed')return;
        panel?.removeEventListener('toggle',onToggle);
        requestAnimationFrame(()=>{
          if(document.activeElement===opener)centerOpener();
        });
      }
      panel.addEventListener('toggle',onToggle);
      centerOpener();
      opener.focus({preventScroll:true});
      opener.click();
    }
  }
  button.focus();
}

export function SaveTool({tool}:{tool:Tool}){
  const {user,signIn,toast}=useApp();
  const button=useRef<HTMLButtonElement>(null),inFlight=useRef(false);
  const [busy,setBusy]=useState(false),[saved,setSaved]=useState(false);
  const save=useCallback(async()=>{
    if(inFlight.current)return;
    inFlight.current=true;
    setBusy(true);
    try{
      const result=await api<{alreadyExists?:boolean}>('/api/workspace',{method:'POST',body:JSON.stringify({
        action:'save',ifAbsent:true,kind:'library',target:tool.id,
        payload:{toolId:tool.id,name:tool.name,status:'interested',purpose:'',note:'',collection:'',plan:''},
      })});
      setSaved(true);
      toast(result.alreadyExists?'이미 내 도구함에 있는 도구입니다.':'내 도구함에 저장했습니다.');
    }catch(error){toast((error as Error).message);}
    finally{inFlight.current=false;setBusy(false);}
  },[tool.id,tool.name,toast]);

  useEffect(()=>{
    if(!user)return;
    const pending=sessionStorage.getItem(pendingSaveKey);
    if(!pending)return;
    const returnTo=currentPage();
    // Older sessions returned to a tool detail page with this query flag.
    const legacy=pending===tool.id&&location.pathname==='/tools/'+tool.id&&new URLSearchParams(location.search).get('save')==='1';
    if(!legacy&&pending!==JSON.stringify({toolId:tool.id,returnTo}))return;
    sessionStorage.removeItem(pendingSaveKey);
    focusSaveButton(button.current);
    void save();
  },[user,tool.id,save]);

  function choose(){
    if(user){void save();return;}
    const returnTo=currentPage();
    sessionStorage.setItem(pendingSaveKey,JSON.stringify({toolId:tool.id,returnTo}));
    signIn(returnTo);
  }
  const label=busy?'저장 중':saved?'저장됨':'도구함에 저장';
  return <button ref={button} type="button" className="button secondary" aria-label={tool.name+' '+label}
    aria-disabled={busy||undefined} onClick={choose}>
    {saved?<Check size={17}/>:<Bookmark size={17}/>} {label}
  </button>;
}
export function ToolCard({tool,rank}:{tool:Tool;rank?:number}){
  const pricing=getToolPricing(tool.id),monthly=comparableMonthlyPrice(pricing);
  return <article className="tool-card interaction-tool-card">
    <div className="tool-card-top">
      {rank!=null&&<span className="rank-number">{rank}</span>}
      <ToolLogo tool={tool} size={46}/>
      <div><h3><Link className="tool-name" href={'/tools/'+tool.id}>{tool.name}<ArrowUpRight size={15} aria-hidden="true"/></Link></h3><span className="metadata">{kindLabels[tool.kind]} · {tool.vendor}</span></div>
      <CompareButton tool={tool} compact/>
    </div>
    <p>{tool.summary}</p>
    <div className="tool-card-bottom"><span className="tool-category">{toolGenres(tool).slice(0,2).map(id=>genreLabels[id]).join(' · ')||categories[tool.category]}</span><span>{pricing?<>{pricing.freeTier==='available'?'무료 플랜 있음':pricing.freeTier==='trial'?'일회성 무료 체험':pricing.freeTier==='unavailable'?'유료 구독':'무료 여부 미확인'}{monthly!==null&&<><br/><strong>대표 유료 {formatUsd(monthly)}/인·월</strong></>}</>:tool.pricing}</span></div>
  </article>;
}
