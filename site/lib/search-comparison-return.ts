type PageNavigation={
  currentEntry?:{index:number};
  activation?:NavigationActivation|null;
};

export function enableSearchComparisonReturn(root:HTMLElement,owner:string|null){
  return enableLinkReturn(root,'a[data-search-comparison]','aisSearchComparisonReturn',owner);
}

export function enableComparisonProductReturn(root:HTMLElement){
  return enableLinkReturn(root,'a[data-comparison-detail]','aisComparedProductReturn',null,{
    keepViewportFor:()=>true,
  });
}

export function enableModelTableReturn(root:HTMLElement){
  return enableLinkReturn(root,'a.rank-model-service, a.rank-app-standing, a.rank-peer-link',
    'aisModelTableReturn',null,{
      positionOf:link=>link.closest('tr')?.id,
      fragmentScope:root,
      keepViewportFor:target=>target.id==='rank-table'||root.contains(target),
    });
}

type FragmentViewport={fragment:string;top:number};

function rememberFragmentViewport(link:HTMLAnchorElement,allow:(target:Element)=>boolean):FragmentViewport|undefined{
  if(!window.location.hash)return;
  const target=document.querySelector(':target');
  if(!target?.id||!allow(target))return;
  const {top,bottom}=link.getBoundingClientRect();
  if(top>=0&&bottom<=window.innerHeight)return {fragment:target.id,top};
}

function restoreFragmentViewport(link:HTMLAnchorElement,saved:FragmentViewport){
  const target=document.querySelector(':target');
  if(!target||target.id!==saved.fragment||!Number.isFinite(saved.top))return;
  const controller=new AbortController();
  const stop=()=>controller.abort();
  const restore=()=>{
    if(controller.signal.aborted)return;
    stop();
    if(document.activeElement!==link||document.querySelector(':target')?.id!==saved.fragment)return;
    const rect=link.getBoundingClientRect();
    if(rect.bottom>0&&rect.top<window.innerHeight)return;
    const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
    const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
    if(Math.abs(target.getBoundingClientRect().top-padding-margin)>2)return;
    window.scrollBy({top:rect.top-saved.top,behavior:'instant'});
  };
  // WebKit can scroll to the fragment again just after pageshow, hiding the restored focus.
  const afterShow=()=>window.requestAnimationFrame(()=>window.requestAnimationFrame(restore));
  const options={capture:true,passive:true,signal:controller.signal};
  for(const event of ['wheel','touchstart','pointerdown','keydown','pagehide','hashchange']){
    window.addEventListener(event,stop,options);
  }
  if(document.readyState==='complete')afterShow();
  else window.addEventListener('pageshow',afterShow,{once:true,signal:controller.signal});
  return stop;
}

type ReturnOptions={
  positionOf?:(link:HTMLAnchorElement)=>string|undefined;
  fragmentScope?:HTMLElement|null;
  keepViewportFor?:(target:Element)=>boolean;
};

function enableLinkReturn(root:HTMLElement,selector:string,returnKey:string,owner:string|null,
  {positionOf=link=>link.dataset?.comparisonDetail,fragmentScope,keepViewportFor}:ReturnOptions={}){
  const navigation=(window as Window & {navigation?:PageNavigation}).navigation;
  if(!navigation?.currentEntry)return;

  let stopViewport:(()=>void)|undefined;
  function remember(event:MouseEvent){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>(selector):null;
    if(!link||link.target&&link.target!=='_self')return;
    const position=positionOf(link);
    const viewport=keepViewportFor&&rememberFragmentViewport(link,keepViewportFor);
    window.history.replaceState({...window.history.state,[returnKey]:{
      index:navigation?.currentEntry?.index,href:link.href,owner,
      ...(position&&{position}),
      ...(viewport&&{viewport}),
    }},'');
  }

  const saved=window.history.state?.[returnKey];
  const activation=navigation.activation;
  // WebKit can rebase a restored entry. Its destination still follows the saved index.
  if(saved&&saved.owner===owner&&activation?.navigationType==='traverse'&&activation.from
    &&activation.from.index===saved.index+1&&activation.from.index>navigation.currentEntry.index
    &&activation.from.url===saved.href){
    const link=Array.from(root.querySelectorAll<HTMLAnchorElement>(selector))
      .find(item=>item.href===saved.href&&(!saved.position||positionOf(item)===saved.position));
    const active=document.activeElement;
    // A native fragment can focus the results section or a different model row on Back.
    const focusedFragment=link&&active?.id&&active.matches(':target')&&(active.contains(link)||fragmentScope?.contains(active));
    if(link&&(active===document.body||focusedFragment)){
      link.focus({preventScroll:true});
    }
    if(link&&keepViewportFor&&saved.viewport&&document.activeElement===link){
      stopViewport=restoreFragmentViewport(link,saved.viewport);
    }
  }
  root.addEventListener('click',remember);
  return ()=>{stopViewport?.();root.removeEventListener('click',remember);};
}
