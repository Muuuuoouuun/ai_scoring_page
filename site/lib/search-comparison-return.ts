const returnKey='aisSearchComparisonReturn';
const compareResult='a[data-search-comparison]';

type SearchNavigation={
  currentEntry?:{index:number};
  activation?:NavigationActivation|null;
};

export function enableSearchComparisonReturn(root:HTMLElement,owner:string|null){
  const navigation=(window as Window & {navigation?:SearchNavigation}).navigation;
  if(!navigation?.currentEntry)return;

  function remember(event:MouseEvent){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>(compareResult):null;
    if(!link||link.target&&link.target!=='_self')return;
    window.history.replaceState({...window.history.state,[returnKey]:{
      index:navigation?.currentEntry?.index,href:link.href,owner,
    }},'');
  }

  const saved=window.history.state?.[returnKey];
  const activation=navigation.activation;
  // WebKit can rebase the restored search index. The outgoing comparison still follows the saved index.
  if(saved&&saved.owner===owner&&activation?.navigationType==='traverse'&&activation.from
    &&activation.from.index===saved.index+1&&activation.from.index>navigation.currentEntry.index
    &&activation.from.url===saved.href&&document.activeElement===document.body){
    const link=Array.from(root.querySelectorAll<HTMLAnchorElement>(compareResult)).find(item=>item.href===saved.href);
    // Preserve the search result's native scroll position and any focus restored by the browser.
    link?.focus({preventScroll:true});
  }
  root.addEventListener('click',remember);
  return ()=>root.removeEventListener('click',remember);
}
