type PageNavigation={
  currentEntry?:{index:number;key?:string};
  activation?:NavigationActivation|null;
};

export function enableSearchResultReturn(root:HTMLElement,owner:string|null){
  const outbound='a[data-search-comparison], a[data-search-page], a.search-function-product[href^="/tools/"], a.search-result-main[href^="/news/"]';
  return enableLinkReturn(root,outbound,'aisSearchComparisonReturn',owner,{
    fragmentScope:root.querySelector<HTMLElement>('#search-functions'),
    keepViewportFor:target=>target.id==='search-suggestions'||target.id==='search-functions',
  });
}

export function enableCommunityFeedReturn(root:HTMLElement,owner:string|null){
  const selector='a.community-post-link, a.community-replies-link, a.community-read-link, a[data-discussion-alternate]';
  return enableLinkReturn(root,selector,'aisCommunityFeedReturn',owner,{
    positionOf:link=>link.matches('a.community-read-link')?'read-more':undefined,
    fragmentScope:root,
    keepViewportFor:target=>root.contains(target),
  });
}

const profileReviewKey='aisProfileReviewReturn';
type ReviewFilters={tool:string;task:string;plan:string};

function sameCommunityList(saved:string,actual:string){
  // Changing the filters replaces the URL on the same community history entry.
  const opened=new URL(saved),from=new URL(actual);
  return opened.pathname==='/community'&&from.pathname==='/community'&&opened.origin===from.origin;
}

export function profileReviewReturnFilters(tool:string,owner:string|null):ReviewFilters|undefined{
  const navigation=(window as Window & {navigation?:PageNavigation}).navigation;
  const saved=window.history.state?.[profileReviewKey];
  const context=saved?.context;
  if(context?.tool===tool&&typeof context.task==='string'&&typeof context.plan==='string'
    &&navigation&&isDirectBack(navigation,saved,owner,sameCommunityList))return context;
}

export function enableProfileReviewReturn(root:HTMLElement,restore:boolean,owner:string|null,filters:ReviewFilters){
  return enableLinkReturn(root,'a[data-profile-review-link]',profileReviewKey,owner,{
    positionOf:link=>link.dataset.profileReviewLink,
    fragmentScope:root,keepViewportFor:target=>root.contains(target),asyncList:true,restore,
    matchesChangedUrl:sameCommunityList,
    context:filters.task||filters.plan?filters:undefined,
  });
}

const activityKey='aisWorkspaceActivityReturn';
type SavedLink={href:string;index:number;entryKey?:string;owner:string|null;position?:string};

function isDirectBack(navigation:PageNavigation,saved:SavedLink|undefined,owner:string|null,matchesChangedUrl?:ReturnOptions['matchesChangedUrl']){
  const current=navigation.currentEntry,from=navigation.activation?.from;
  if(!saved||saved.owner!==owner||!current||!from||navigation.activation?.navigationType!=='traverse')return false;
  // Evicting the oldest history entry shifts Chromium's indices. WebKit can instead replace the entry key on Back.
  const originIndex=saved.entryKey&&saved.entryKey===current.key?current.index:saved.index;
  return from.index===originIndex+1&&from.index>current.index
    &&(from.url===saved.href||Boolean(from.url&&matchesChangedUrl?.(saved.href,from.url)));
}

export function workspaceActivityReturn(owner:string|null){
  const navigation=(window as Window & {navigation?:PageNavigation}).navigation;
  const saved=window.history.state?.[activityKey] as SavedLink|undefined;
  if(navigation&&saved?.position&&isDirectBack(navigation,saved,owner))return {href:saved.href,date:saved.position};
}

export function enableWorkspaceActivityReturn(root:HTMLElement,owner:string|null,restore=true){
  return enableLinkReturn(root,'a[data-activity-date]',activityKey,owner,{
    positionOf:link=>link.dataset.activityDate,
    keepViewportFor:target=>root.contains(target),
    asyncList:true,restore,
  });
}

export function enableComparisonProductReturn(root:HTMLElement){
  return enableLinkReturn(root,'a[data-comparison-detail]','aisComparedProductReturn',null,{
    keepViewportFor:()=>true,
  });
}

export function enableModelTableReturn(root:HTMLElement){
  return enableLinkReturn(root,'a.rank-model-name, a.rank-model-service, a.rank-app-standing, a.rank-peer-link',
    'aisModelTableReturn',null,{
      positionOf:link=>link.closest('tr')?.id,
      publisherSelector:'a.rank-model-name',
      fragmentScope:root,
      keepViewportFor:target=>target.id==='rank-table'||root.contains(target),
    });
}

type FragmentViewport={fragment:string;top:number};

function rememberFragmentViewport(link:HTMLAnchorElement,allow:(target:Element)=>boolean,includePlainPage=false,includePartial=false):FragmentViewport|undefined{
  if(!window.location.hash&&!includePlainPage)return;
  const target=document.querySelector(':target');
  if(window.location.hash&&(!target?.id||!allow(target)))return;
  const {top,bottom}=link.getBoundingClientRect();
  if(includePartial?bottom>0&&top<window.innerHeight:top>=0&&bottom<=window.innerHeight)return {fragment:target?.id??'',top};
}

function restoreFragmentViewport(link:HTMLAnchorElement,saved:FragmentViewport,publisherBack=false,asyncList=false){
  const target=document.querySelector(':target');
  if((target?.id??'')!==saved.fragment||!Number.isFinite(saved.top))return;
  const controller=new AbortController();
  const stop=()=>controller.abort();
  const restore=()=>{
    if(controller.signal.aborted)return;
    stop();
    if(document.activeElement!==link||(document.querySelector(':target')?.id??'')!==saved.fragment)return;
    const rect=link.getBoundingClientRect();
    // A cold return from another origin can reset the whole document to the top.
    if(asyncList){
      if(rect.bottom>0&&rect.top<window.innerHeight)return;
    }else if(!(publisherBack&&window.scrollY===0&&rect.top>saved.top)){
      if(!target||rect.bottom>0&&rect.top<window.innerHeight)return;
      const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
      const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
      if(Math.abs(target.getBoundingClientRect().top-padding-margin)>2)return;
    }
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
  publisherSelector?:string;
  fragmentScope?:HTMLElement|null;
  keepViewportFor?:(target:Element)=>boolean;
  asyncList?:boolean;
  restore?:boolean;
  matchesChangedUrl?:(saved:string,actual:string)=>boolean;
  context?:Record<string,string>;
};

function enableLinkReturn(root:HTMLElement,selector:string,returnKey:string,owner:string|null,
  {positionOf=link=>link.dataset?.comparisonDetail,publisherSelector,fragmentScope,keepViewportFor,asyncList=false,restore=true,matchesChangedUrl,context}:ReturnOptions={}){
  const navigation=(window as Window & {navigation?:PageNavigation}).navigation;
  if(!navigation?.currentEntry)return;

  let stopViewport:(()=>void)|undefined;
  function remember(event:MouseEvent){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>(selector):null;
    if(!link||link.target&&link.target!=='_self')return;
    const position=positionOf(link);
    const publisher=Boolean(publisherSelector&&link.matches(publisherSelector));
    const viewport=keepViewportFor&&rememberFragmentViewport(link,keepViewportFor,publisher||asyncList,asyncList);
    window.history.replaceState({...window.history.state,[returnKey]:{
      index:navigation?.currentEntry?.index,entryKey:navigation?.currentEntry?.key,href:link.href,owner,
      ...(position&&{position}),
      ...(context&&{context}),
      ...(publisher&&{publisher:true}),
      ...(viewport&&{viewport}),
    }},'');
  }

  const saved=window.history.state?.[returnKey];
  const activation=navigation.activation;
  function forgetPublisher(){
    if(!publisherSelector||!window.history.state?.[returnKey]?.publisher)return;
    const state={...window.history.state};
    delete state[returnKey];
    window.history.replaceState(state,'');
  }
  function onPageShow(event:PageTransitionEvent){
    // A cached document already retains native focus and never remounts this region.
    if(event.persisted)forgetPublisher();
  }
  // Cross-origin entries hide activation.from. Consume the publisher click on the first return.
  const publisherBack=Boolean(publisherSelector&&saved?.publisher&&activation?.navigationType==='traverse'&&!activation.from
    &&(window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined)?.type==='back_forward');
  forgetPublisher();
  if(restore&&saved&&(isDirectBack(navigation,saved,owner,matchesChangedUrl)||publisherBack&&saved.owner===owner)){
    const link=Array.from(root.querySelectorAll<HTMLAnchorElement>(selector))
      .find(item=>item.href===saved.href&&(!saved.position||positionOf(item)===saved.position));
    const active=document.activeElement;
    // A native fragment can focus the results section or a different model row on Back.
    const focusedFragment=link&&active?.id&&active.matches(':target')&&(active.contains(link)||fragmentScope?.contains(active));
    if(link&&(active===document.body||focusedFragment)){
      link.focus({preventScroll:true});
    }
    if(link&&keepViewportFor&&saved.viewport&&document.activeElement===link){
      stopViewport=restoreFragmentViewport(link,saved.viewport,publisherBack,asyncList);
    }
  }
  root.addEventListener('click',remember);
  if(publisherSelector)window.addEventListener('pageshow',onPageShow);
  return ()=>{
    stopViewport?.();root.removeEventListener('click',remember);
    if(publisherSelector)window.removeEventListener('pageshow',onPageShow);
  };
}
