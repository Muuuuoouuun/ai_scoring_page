'use client';

import {useEffect,useRef,useState,type FormEvent,type KeyboardEvent} from 'react';
import Link from '@/components/Link';
import {ArrowRight,ChevronDown,Search} from '@/components/Icons';

type Choice={id:string;name:string;aliases?:string[];logo?:string};
type Group={label:string;choices:Choice[]};
type Item=Choice&{kind:string};

const koreanNames:Record<string,string[]>={
  chatgpt:['챗지피티','챗GPT'],claude:['클로드'],gemini:['제미나이','제미니'],perplexity:['퍼플렉시티'],
  cursor:['커서'],github:['깃허브 코파일럿','깃헙 코파일럿'],midjourney:['미드저니'],gpt:['지피티'],
  notion:['노션'],figma:['피그마'],canva:['캔바'],slack:['슬랙'],zapier:['재피어'],make:['메이크'],
  linear:['리니어'],supabase:['수파베이스','슈파베이스'],vercel:['버셀'],openai:['오픈AI','오픈에이아이'],
  codex:['코덱스'],grok:['그록'],
};

function normalize(value:string){return value.normalize('NFKC').toLowerCase().replace(/[\s_-]/g,'');}

function Logo({item}:{item:Item}){
  return <img alt="" width={28} height={28} loading="lazy" decoding="async" src={'/api/logos/'+item.id+(item.logo?'?v='+encodeURIComponent(item.logo):'')}/>;
}

function SearchPicker({name,label,items,value,excluded,onSelect}:{
  name:string;label:string;items:Item[];value:string;excluded:string;onSelect:(id:string)=>void;
}){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [active,setActive]=useState(0);
  const [above,setAbove]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const list=useRef<HTMLUListElement>(null);
  const id='compare-direct-'+name;
  const selected=items.find(item=>item.id===value);
  const term=normalize(query);
  const matches=items.filter(item=>[
    item.name,item.id,item.kind,...(item.aliases||[]),...(koreanNames[item.id.split('-')[0]]||[]),
  ].some(text=>normalize(text).includes(term)));
  const choices=matches.filter(item=>item.id!==excluded);
  const current=choices[active];

  useEffect(()=>{
    if(!open||!current||!list.current) return;
    const row=document.getElementById(id+'-'+current.id);
    if(!row) return;
    const top=row.offsetTop, bottom=top+row.offsetHeight;
    if(top<list.current.scrollTop) list.current.scrollTop=top;
    else if(bottom>list.current.scrollTop+list.current.clientHeight) list.current.scrollTop=bottom-list.current.clientHeight;
  },[open,current,id]);

  function show(){
    if(open) return;
    const bounds=input.current?.getBoundingClientRect();
    setAbove(Boolean(bounds&&window.innerHeight-bounds.bottom<245&&bounds.top>window.innerHeight-bounds.bottom));
    setQuery('');
    setActive(Math.max(0,items.filter(item=>item.id!==excluded).findIndex(item=>item.id===value)));
    setOpen(true);
  }
  function choose(item:Item){
    onSelect(item.id);
    setOpen(false);
  }
  function keyDown(event:KeyboardEvent<HTMLInputElement>){
    if(event.nativeEvent.isComposing||event.keyCode===229) return;
    if(event.key==='Escape'&&open){event.preventDefault();setOpen(false);return;}
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();
      if(!open){show();return;}
      const step=event.key==='ArrowDown'?1:-1;
      setActive(index=>Math.max(0,Math.min(choices.length-1,index+step)));
    }else if(event.key==='Enter'&&open){
      event.preventDefault();
      if(current) choose(current);
    }
  }

  return <div className="direct-field">
    <label htmlFor={id}>{label}</label>
    <div className="direct-input">
      <span className="direct-icon" aria-hidden="true">{selected&&!open?<Logo item={selected}/>:<Search size={18}/>}</span>
      <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={open?id+'-list':undefined}
        aria-activedescendant={open&&current?id+'-'+current.id:undefined} aria-required="true" autoComplete="off"
        placeholder="도구 이름 검색" value={open?query:selected?.name||''} onFocus={show} onClick={show}
        onBlur={()=>setOpen(false)} onChange={event=>{if(!open) show();setQuery(event.target.value);setActive(0);}} onKeyDown={keyDown}/>
      <span className="direct-trailing" aria-hidden="true">{selected&&!open?selected.kind:<ChevronDown size={15}/>}</span>
    </div>
    <input type="hidden" name={name} value={value}/>
    {open&&<div className={'direct-popover'+(above?' direct-above':'')}>
      <ul ref={list} id={id+'-list'} role="listbox" aria-label={label+' 검색 결과'}>
        {choices.map((item,index)=><li key={item.id} id={id+'-'+item.id} role="option" aria-selected={item.id===value}
          className={index===active?'direct-active':undefined} onMouseDown={event=>event.preventDefault()} onClick={()=>choose(item)}>
          <Logo item={item}/><span>{item.name}</span><small>{item.kind}</small>
        </li>)}
      </ul>
      {!choices.length&&<p role="status">{matches.length?'다른 쪽에서 이미 선택한 도구입니다.':'검색 결과가 없습니다.'}</p>}
    </div>}
  </div>;
}

export default function DirectPicker({groups,initialFirst,initialSecond,initialError}:{
  groups:Group[];initialFirst:string;initialSecond:string;initialError:string;
}){
  const [enhanced,setEnhanced]=useState(false);
  const [first,setFirst]=useState(initialFirst);
  const [second,setSecond]=useState(initialSecond);
  const [error,setError]=useState(initialError);
  const form=useRef<HTMLFormElement>(null);
  const items=groups.flatMap(({label,choices})=>choices.map(choice=>({...choice,kind:label})));

  useEffect(()=>{
    if(!form.current) return;
    const fields=new FormData(form.current);
    setFirst(String(fields.get('first')||''));
    setSecond(String(fields.get('second')||''));
    setEnhanced(true);
  },[]);

  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    const left=String(fields.get('first')||'');
    const right=String(fields.get('second')||'');
    if(!left||!right||left===right){
      setError('서로 다른 두 도구를 선택해 주세요.');
      document.getElementById('compare-direct-'+(!left?'first':'second'))?.focus();
      return;
    }
    window.location.assign('/compare?ids='+encodeURIComponent(left)+','+encodeURIComponent(right));
  }

  return <section className="compare-direct" id="compare-direct" aria-labelledby="compare-direct-title" tabIndex={-1}>
    <h2 id="compare-direct-title">직접 비교</h2>
    <form ref={form} action="/compare" method="get" onSubmit={submit}>
      {(['first','second'] as const).map((name,index)=>{
        const label=index===0?'첫 번째 도구':'두 번째 도구';
        const value=index===0?first:second;
        const excluded=index===0?second:first;
        return enhanced?<SearchPicker key={name} name={name} label={label} items={items} value={value} excluded={excluded}
          onSelect={id=>{(index===0?setFirst:setSecond)(id);setError('');}}/>:<label key={name}>
          <span>{label}</span>
          <select required name={name} defaultValue={value}>
            <option value="" disabled>도구 선택</option>
            {groups.map(group=><optgroup key={group.label} label={group.label}>{group.choices.map(choice=>
              <option key={choice.id} value={choice.id} disabled={choice.id===excluded}>{choice.name}</option>
            )}</optgroup>)}
          </select>
        </label>;
      })}
      <button type="submit">비교표 보기<ArrowRight size={17} aria-hidden="true"/></button>
      {error&&<p className="compare-direct-error" role="alert">{error}</p>}
    </form>
    <Link href="/explore" className="compare-direct-explore">전체 도구 탐색<ArrowRight size={14} aria-hidden="true"/></Link>
  </section>;
}
