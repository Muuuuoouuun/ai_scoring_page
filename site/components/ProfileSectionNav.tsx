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
    const main=nav.current?.closest('main');
    if(!main)return;
    const targets=sections.map(([id])=>document.getElementById(id)).filter((el):el is HTMLElement=>el!==null);
    let frame=0;
    const sync=()=>{
      frame=0;
      const root=document.documentElement;
      const top=parseFloat(getComputedStyle(root).scrollPaddingTop)+2;
      let active='';
      for(const section of targets){
        if(section.getBoundingClientRect().top<=top)active=section.id;
      }
      if(window.scrollY>0&&window.scrollY+innerHeight>=root.scrollHeight-2)active='related';
      setCurrent(active);
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(sync);};
    const resize=new ResizeObserver(schedule);
    resize.observe(main);
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    window.addEventListener('pageshow',schedule);
    schedule();
    return ()=>{
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
      window.removeEventListener('pageshow',schedule);
    };
  },[]);

  return <nav ref={nav} className="profile-nav" aria-label="상세 항목">
    {sections.map(([id,label,short])=>{
      const includesReading=id==='reviews'&&hasExternalReading;
      const fullLabel=includesReading?'후기·외부 글':label;
      const shortLabel=includesReading?'후기·사례':short;
      return <a key={id} href={'#'+id} aria-label={includesReading?undefined:label} aria-current={id===current?'location':undefined}>
        {fullLabel===shortLabel?fullLabel:<><span className="profile-nav-full">{fullLabel}</span><span className="profile-nav-short">{shortLabel}</span></>}
      </a>;
    })}
  </nav>;
}
