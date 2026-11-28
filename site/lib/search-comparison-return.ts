type PageNavigation={
  currentEntry?:{index:number};
  activation?:NavigationActivation|null;
};

export function enableSearchComparisonReturn(root:HTMLElement,owner:string|null){
  return enableLinkReturn(root,'a[data-search-comparison]','aisSearchComparisonReturn',owner);
}

export function enableComparisonProductReturn(root:HTMLElement){
  return enableLinkReturn(root,'a[data-comparison-detail]','aisComparedProductReturn',null);
}

function enableLinkReturn(root:HTMLElement,selector:string,returnKey:string,owner:string|null){
  const navigation=(window as Window & {navigation?:PageNavigation}).navigation;
  if(!navigation?.currentEntry)return;

  function remember(event:MouseEvent){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>(selector):null;
    if(!link||link.target&&link.target!=='_self')return;
    window.history.replaceState({...window.history.state,[returnKey]:{
      index:navigation?.currentEntry?.index,href:link.href,owner,
      ...(link.dataset?.comparisonDetail&&{position:link.dataset.comparisonDetail}),
    }},'');
  }

  const saved=window.history.state?.[returnKey];
  const activation=navigation.activation;
  // WebKit can rebase a restored entry. Its destination still follows the saved index.
  if(saved&&saved.owner===owner&&activation?.navigationType==='traverse'&&activation.from
    &&activation.from.index===saved.index+1&&activation.from.index>navigation.currentEntry.index
    &&activation.from.url===saved.href){
    const link=Array.from(root.querySelectorAll<HTMLAnchorElement>(selector))
      .find(item=>item.href===saved.href&&(!saved.position||item.dataset.comparisonDetail===saved.position));
    const active=document.activeElement;
    // A native fragment can focus the results section when WebKit restores this entry.
    if(link&&(active===document.body||(active?.id&&active.matches(':target')&&active.contains(link)))){
      link.focus({preventScroll:true});
    }
  }
  root.addEventListener('click',remember);
  return ()=>root.removeEventListener('click',remember);
}
