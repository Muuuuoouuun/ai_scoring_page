'use client';
import Link from '@/components/Link';
import {usePathname} from 'next/navigation';
import {useState,useRef,useEffect} from 'react';
import {useApp} from './Provider';
import Feedback from './Feedback';
import {UserRound} from 'lucide-react';
import {Search,Menu,X,ArrowRight,Layers} from './Icons';
import './interaction-polish.css';
const isCurrent=(href:string,path:string)=>href==='/'?path==='/':path.startsWith(href)||href==='/explore'&&path.startsWith('/tools');
const nav=[['/','발견'],['/ranking','랭킹'],['/compare','비교'],['/community','커뮤니티'],['/explore','도구 탐색'],['/news','소식·행사']];
export function Header(){const path=usePathname();return <HeaderNavigation key={path} path={path}/>;}
function HeaderNavigation({path}:{path:string}){
  const [open,setOpen]=useState(false),{user}=useApp();
  const headerRef=useRef<HTMLElement>(null),menuRef=useRef<HTMLElement>(null),toggleRef=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const header=headerRef.current;
    if(!header)return;
    const root=document.documentElement;
    const measure=()=>root.style.setProperty('--masthead-height',header.getBoundingClientRect().height+'px');
    const observer=new ResizeObserver(measure);
    observer.observe(header);
    measure();
    return ()=>{observer.disconnect();root.style.removeProperty('--masthead-height');};
  },[]);
  useEffect(()=>{
    if(!open)return;
    const menu=menuRef.current;
    (menu?.querySelector<HTMLAnchorElement>('[aria-current="page"]')||menu?.querySelector<HTMLAnchorElement>('a'))?.focus({preventScroll:true});
    const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!headerRef.current?.contains(event.target))setOpen(false);};
    const desktop=window.matchMedia('(min-width: 761px)');
    const resize=()=>{if(desktop.matches)setOpen(false);};
    document.addEventListener('pointerdown',outside);
    desktop.addEventListener('change',resize);
    return()=>{document.removeEventListener('pointerdown',outside);desktop.removeEventListener('change',resize);};
  },[open]);
  return <><a className="skip" href="#main">본문으로 이동</a><header ref={headerRef} className="site-header" data-menu-open={open||undefined} onKeyDown={e=>{if(open&&e.key==='Escape'){e.preventDefault();setOpen(false);toggleRef.current?.focus();}}} onBlur={e=>{
    // WebKit can blur the current link before a pointer click without focusing its destination.
    // Outside pointer presses are already handled by the document listener.
    if (open && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>
    <div className="header-inner">
      <Link href="/" className="brand" aria-label="AIs 홈" onClick={()=>setOpen(false)}>AI<em>s</em></Link>
      <nav id="primary-navigation" ref={menuRef} aria-label="주 메뉴" className={open?'open':''}>
        {nav.map(([href,label])=><Link key={href} href={href} onClick={()=>setOpen(false)} className={isCurrent(href,path)?'active':''} aria-current={isCurrent(href,path)?'page':undefined}><span>{label}</span><ArrowRight className="nav-link-arrow" size={16} aria-hidden="true"/></Link>)}
      </nav>
      <div className="header-actions">
        <Link className="icon-button" href="/search" aria-label="전체 검색" onClick={()=>setOpen(false)}><Search size={19} aria-hidden="true"/></Link>
        <Link href="/my" className="my-page-link" aria-current={path==='/my'?'page':undefined} onClick={()=>setOpen(false)}>
          <UserRound size={17} aria-hidden="true"/><span>마이페이지</span>
        </Link>
        {!user&&path!=='/my'&&<a className="account-button" href="/signin-with-chatgpt?return_to=/my" target="_top">로그인</a>}
        <button ref={toggleRef} type="button" className="mobile-menu icon-button" aria-controls="primary-navigation" aria-label={open?'메뉴 닫기':'메뉴 열기'} aria-expanded={open} onClick={()=>setOpen(current=>!current)}>{open?<X size={22} aria-hidden="true"/>:<Menu size={22} aria-hidden="true"/>}</button>
      </div>
    </div>
  </header></>;
}
export function Footer(){return <footer className="site-footer"><div className="footer-inner"><Link className="brand small" href="/">AI<em>s</em></Link><p>AI·SaaS를 이해하고, 나에게 맞게.</p><div><Link href="/github">GitHub 탐색</Link><Link href="/my">마이페이지</Link><Link href="/about">소개·평가 기준</Link><Link href="/cancellation">구독 해지 안내</Link><Link href="/privacy">개인정보</Link><Link href="/sources">출처·갱신 현황</Link><Feedback/></div></div></footer>;}
export function CompareDock(){const {compare,toggleCompare,toast}=useApp(),path=usePathname();if(!compare.length||path==='/compare')return null;return <aside className="compare-dock interaction-compare-dock" aria-label="비교 목록"><span className="compare-dock-symbol" aria-hidden="true"><Layers size={19}/></span><span className="compare-dock-summary" role="status" aria-live="polite" aria-atomic="true">비교할 도구 <strong key={compare.length}>{compare.length}<span>/3</span></strong></span><Link className="button primary small" href={'/compare?ids='+compare.join(',')}>비교하기<ArrowRight size={16} aria-hidden="true"/></Link><button type="button" className="icon-button" aria-label="비교 목록 비우기" onClick={()=>{compare.forEach(toggleCompare);toast('비교 목록을 비웠습니다.');}}><X size={18} aria-hidden="true"/></button></aside>;}
