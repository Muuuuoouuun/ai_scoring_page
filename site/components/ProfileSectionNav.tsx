'use client';

import {useEffect,useRef,useState} from 'react';

const sections=[
  ['features','기능·조건','기능'],['official','공식 글·소식','공식 글'],['pricing','가격','가격'],
  ['ratings','평가','평가'],['reviews','사용자 후기','후기'],['related','유사 도구','유사 도구'],
] as const;

export default function ProfileSectionNav({hasExternalReading=false}:{hasExternalReading?:boolean}){
  const nav=useRef<HTMLElement>(null);
  const [current,setCurrent]=useState('');

  useEffect(()=>{
    const menu=nav.current;
    const main=menu?.closest('main');
    if(!menu||!main)return;
    const targets=sections.map(([id])=>main.querySelector<HTMLElement>('#'+id)).filter((el):el is HTMLElement=>el!==null);
    let frame=0;
    let extraHeight=0;
    const entry=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
    let initialTarget=entry?.type==='back_forward'?null:main.querySelector<HTMLElement>(':target');
    let positionedInitialTarget=false;
    const initialEvents=new AbortController();
    const endInitialAlignment=()=>{initialTarget=null;initialEvents.abort();};
    if(initialTarget){
      for(const event of ['pointerdown','keydown','wheel','hashchange','popstate','pagehide']){
        window.addEventListener(event,endInitialAlignment,{capture:true,passive:true,signal:initialEvents.signal});
      }
    }
    const sync=()=>{
      frame=0;
      const root=document.documentElement;
      const top=parseFloat(getComputedStyle(root).scrollPaddingTop)+extraHeight+2;
      let active='';
      for(const section of targets){
        if(section.getBoundingClientRect().top<=top)active=section.id;
      }
      if(window.scrollY>0&&window.scrollY+innerHeight>=root.scrollHeight-2)active='related';
      setCurrent(active);
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(sync);};
    const measure=()=>{
      const reserved=parseFloat(getComputedStyle(main).getPropertyValue('--profile-nav-height'))||0;
      const height=getComputedStyle(menu).position==='sticky'?menu.offsetHeight:0;
      extraHeight=Math.max(0,height-reserved);
      main.style.setProperty('--profile-nav-extra',extraHeight+'px');
      // A saved fragment can be positioned before the menu wraps or the reviews load.
      if(initialTarget?.matches(':target')){
        const expected=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)+extraHeight;
        const targetTop=initialTarget.getBoundingClientRect().top;
        const delta=Math.abs(targetTop-expected);
        if(delta>1&&(positionedInitialTarget||targetTop<0||delta<innerHeight)){
          initialTarget.scrollIntoView({block:'start',behavior:'instant'});
        }
        if(!positionedInitialTarget)positionedInitialTarget=Math.abs(initialTarget.getBoundingClientRect().top-expected)<=1;
      }
      schedule();
    };
    menu.dataset.measured='';
    const resize=new ResizeObserver(measure);
    resize.observe(menu);
    resize.observe(main);
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',measure);
    window.addEventListener('pageshow',schedule);
    measure();
    return ()=>{
      resize.disconnect();
      endInitialAlignment();
      cancelAnimationFrame(frame);
      delete menu.dataset.measured;
      main.style.removeProperty('--profile-nav-extra');
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',measure);
      window.removeEventListener('pageshow',schedule);
    };
  },[]);

  return <nav ref={nav} className="profile-nav" aria-label="상세 항목">
    {sections.map(([id,label,short])=>{
      const includesReading=id==='reviews'&&hasExternalReading;
      const fullLabel=includesReading?'후기·외부 글':label;
      const shortLabel=includesReading?fullLabel:short;
      return <a key={id} href={'#'+id} aria-label={includesReading?undefined:label} aria-current={id===current?'location':undefined}>
        {fullLabel===shortLabel?fullLabel:<><span className="profile-nav-full">{fullLabel}</span><span className="profile-nav-short">{shortLabel}</span></>}
      </a>;
    })}
  </nav>;
}
