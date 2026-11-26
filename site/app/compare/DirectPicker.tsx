'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from '@/components/Link';
import {ArrowRight} from '@/components/Icons';

type Group={label:string;choices:{id:string;name:string}[]};

export default function DirectPicker({groups,initialFirst,initialSecond,initialError}:{
  groups:Group[];initialFirst:string;initialSecond:string;initialError:string;
}){
  const [first,setFirst]=useState(initialFirst);
  const [second,setSecond]=useState(initialSecond);
  const [error,setError]=useState(initialError);
  const form=useRef<HTMLFormElement>(null);

  useEffect(()=>{
    if(!form.current) return;
    const fields=new FormData(form.current);
    setFirst(String(fields.get('first')||''));
    setSecond(String(fields.get('second')||''));
  },[]);

  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    const left=String(fields.get('first')||'');
    const right=String(fields.get('second')||'');
    if(!left||!right||left===right){
      setError('서로 다른 두 도구를 선택해 주세요.');
      return;
    }
    window.location.assign('/compare?ids='+encodeURIComponent(left)+','+encodeURIComponent(right));
  }

  return <section className="compare-direct" id="compare-direct" aria-labelledby="compare-direct-title" tabIndex={-1}>
    <h2 id="compare-direct-title">직접 비교</h2>
    <form ref={form} action="/compare" method="get" onSubmit={submit}>
      {(['first','second'] as const).map((name,index)=><label key={name}>
        <span>{index===0?'첫 번째 도구':'두 번째 도구'}</span>
        <select required name={name} defaultValue={index===0?initialFirst:initialSecond} onChange={event=>{
          (index===0?setFirst:setSecond)(event.target.value);
          setError('');
        }}>
          <option value="" disabled>도구 선택</option>
          {groups.map(group=><optgroup key={group.label} label={group.label}>{group.choices.map(choice=>
            <option key={choice.id} value={choice.id} disabled={choice.id===(index===0?second:first)}>{choice.name}</option>
          )}</optgroup>)}
        </select>
      </label>)}
      <button type="submit">비교표 보기<ArrowRight size={17} aria-hidden="true"/></button>
      {error&&<p className="compare-direct-error" role="alert">{error}</p>}
    </form>
    <Link href="/explore" className="compare-direct-explore">전체 도구 탐색<ArrowRight size={14} aria-hidden="true"/></Link>
  </section>;
}
