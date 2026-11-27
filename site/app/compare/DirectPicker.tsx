'use client';

import {useEffect,useLayoutEffect,useRef,useState,type FormEvent,type KeyboardEvent} from 'react';
import {ArrowRight,ChevronDown,Search} from '@/components/Icons';

type Choice={id:string;name:string;aliases?:string[];logo?:string};
type Group={label:string;choices:Choice[]};
type Item=Choice&{kind:string};

function normalize(value:string){return value.normalize('NFKC').toLowerCase().replace(/[\s_-]/g,'');}

function Logo({item}:{item:Item}){
  return <img alt="" width={28} height={28} loading="lazy" decoding="async" src={'/api/logos/'+item.id+(item.logo?'?v='+encodeURIComponent(item.logo):'')}/>;
}

function SearchPicker({name,inputId,label,items,value,excluded,onSelect,onEdit,inlineResults=false}:{
  name:string;inputId?:string;label:string;items:Item[];value:string;excluded?:string;onSelect:(id:string)=>void;onEdit?:()=>void;inlineResults?:boolean;
}){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [active,setActive]=useState(0);
  const [placement,setPlacement]=useState<{above:boolean;height?:number}>({above:false});
  const field=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const list=useRef<HTMLUListElement>(null);
  const id=inputId||'compare-direct-'+name;
  const selected=items.find(item=>item.id===value);
  const term=normalize(query);
  const matches=items.filter(item=>[
    item.name,item.id,item.kind,...(item.aliases||[]),
  ].some(text=>normalize(text).includes(term)));
  const choices=matches.filter(item=>item.id!==excluded);
  const current=choices[active];

  useLayoutEffect(()=>{
    if(!open||inlineResults) return;
    const viewport=window.visualViewport;
    const header=document.querySelector('.site-header');
    function place(){
      if(!field.current||!input.current||!list.current) return;
      if(window.matchMedia('(max-width: 560px)').matches){
        setPlacement(previous=>previous.height===undefined?previous:{above:false});
        return;
      }
      const top=viewport?.offsetTop??0;
      const visibleHeight=viewport?.height??window.innerHeight;
      // Leave room for the panel border, padding and gap on either side.
      const below=Math.max(0,top+visibleHeight-input.current.getBoundingClientRect().bottom-16);
      const above=Math.max(0,field.current.getBoundingClientRect().top-Math.max(top,header?.getBoundingClientRect().bottom??0)-16);
      const desired=Math.min(236,visibleHeight*.35,list.current.scrollHeight||44);
      const openAbove=below<desired&&above>below;
      const height=Math.floor(Math.min(236,visibleHeight*.35,openAbove?above:below));
      setPlacement(previous=>previous.above===openAbove&&previous.height===height?previous:{above:openAbove,height});
    }
    place();
    window.addEventListener('resize',place);
    window.addEventListener('scroll',place,{passive:true});
    viewport?.addEventListener('resize',place);
    viewport?.addEventListener('scroll',place);
    return ()=>{
      window.removeEventListener('resize',place);
      window.removeEventListener('scroll',place);
      viewport?.removeEventListener('resize',place);
      viewport?.removeEventListener('scroll',place);
    };
  },[open,choices.length,inlineResults]);

  useEffect(()=>{
    if(!open||!current||!list.current) return;
    const row=document.getElementById(id+'-'+current.id);
    if(!row) return;
    const top=row.offsetTop, bottom=top+row.offsetHeight;
    if(top<list.current.scrollTop) list.current.scrollTop=top;
    else if(bottom>list.current.scrollTop+list.current.clientHeight) list.current.scrollTop=bottom-list.current.clientHeight;
  },[open,current,id,placement.height]);

  function show(){
    if(open) return;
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

  return <div className="direct-field" ref={field}>
    <label htmlFor={id}>{label}</label>
    <div className="direct-input">
      <span className="direct-icon" aria-hidden="true">{selected&&!open?<Logo item={selected}/>:<Search size={18}/>}</span>
      <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={open?id+'-list':undefined}
        aria-activedescendant={open&&current?id+'-'+current.id:undefined} aria-required="true" autoComplete="off"
        placeholder="도구 이름 검색" value={open?query:selected?.name||''} onFocus={show} onClick={show}
        onBlur={()=>setOpen(false)} onChange={event=>{if(!open) show();onEdit?.();setQuery(event.target.value);setActive(0);}} onKeyDown={keyDown}/>
      <span className="direct-trailing" aria-hidden="true">{selected&&!open?selected.kind:<ChevronDown size={15}/>}</span>
    </div>
    <input type="hidden" name={name} value={value}/>
    {open&&<div className={'direct-popover'+(placement.above?' direct-above':'')}>
      <ul ref={list} style={{maxHeight:placement.height}} id={id+'-list'} role="listbox" aria-label={label+' 검색 결과'}>
        {choices.map((item,index)=><li key={item.id} id={id+'-'+item.id} role="option" aria-selected={item.id===value}
          className={index===active?'direct-active':undefined} onMouseDown={event=>event.preventDefault()} onClick={()=>choose(item)}>
          <Logo item={item}/><span>{item.name}</span><small>{item.kind}</small>
        </li>)}
      </ul>
      {!choices.length&&<p role="status">{matches.length?'다른 쪽에서 이미 선택한 도구입니다.':'검색 결과가 없습니다.'}</p>}
    </div>}
  </div>;
}

export function SelectionPickerForm({groups,selected,changing,label}:{
  groups:Group[];selected:string[];changing?:string;label:string;
}){
  const [enhanced,setEnhanced]=useState(false);
  const [value,setValue]=useState('');
  const nativeField=useRef<HTMLSelectElement>(null);
  const inputId='comparison-choice-'+(changing||'add');
  useEffect(()=>{
    setValue(nativeField.current?.value||'');
    setEnhanced(true);
  },[]);

  const field=enhanced
    ?<SearchPicker name="ids" inputId={inputId} label={label} items={groups.flatMap(group=>group.choices.map(choice=>({...choice,kind:group.label})))}
      value={value} onSelect={setValue} onEdit={()=>setValue('')} inlineResults/>
    :<div><label htmlFor={inputId}>{label}</label>
      <select ref={nativeField} id={inputId} name="ids" defaultValue="" required>
        <option value="" disabled>도구를 선택하세요</option>
        {groups.map(group=><optgroup key={group.label} label={group.label}>
          {group.choices.map(tool=><option key={tool.id} value={tool.id}>{tool.name}</option>)}
        </optgroup>)}
      </select></div>;

  return <form method="get" action="/compare" className="comparison-picker-form">
    {selected.map(id=>id===changing?<div key={id}>{field}</div>:<input key={id} type="hidden" name="ids" value={id}/>)}
    {!changing&&field}
    <button type="submit" disabled={enhanced&&!value}>{changing?'교체하기':'비교에 추가'}<ArrowRight size={13} aria-hidden="true"/></button>
  </form>;
}

export default function DirectPicker({groups,initialFirst,initialSecond,initialError,fixedFirst=false}:{
  groups:Group[];initialFirst:string;initialSecond:string;initialError:string;fixedFirst?:boolean;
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
      setError(fixedFirst?'비교할 상대 도구를 선택해 주세요.':'서로 다른 두 도구를 선택해 주세요.');
      document.getElementById('compare-direct-'+(!left?'first':'second'))?.focus();
      return;
    }
    window.location.assign('/compare?ids='+encodeURIComponent(left)+','+encodeURIComponent(right));
  }

  return <section className="compare-direct" id="compare-direct" aria-labelledby="compare-direct-title" tabIndex={-1}>
    <h2 id="compare-direct-title" className="sr-only">도구 직접 선택</h2>
    <form ref={form} action="/compare" method="get" onSubmit={submit}>
      {(['first','second'] as const).map((name,index)=>{
        if(fixedFirst&&name==='first')return <input key={name} type="hidden" name="first" value={initialFirst}/>;
        const label=fixedFirst?'비교 상대 찾기':index===0?'첫 번째 도구':'두 번째 도구';
        const value=index===0?first:second;
        const excluded=index===0?second:first;
        return enhanced?<SearchPicker key={name} name={name} label={label} items={items} value={value} excluded={excluded} inlineResults={fixedFirst}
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
      <button type="submit" disabled={fixedFirst&&enhanced&&!second}>비교표 보기<ArrowRight size={17} aria-hidden="true"/></button>
      {error&&<p className="compare-direct-error" role="alert">{error}</p>}
    </form>
  </section>;
}
