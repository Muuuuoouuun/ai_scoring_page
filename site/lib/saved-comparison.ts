import {documentFocus} from './comparison-focus';

export function comparisonBookmarkKey(target:string,requestedFocus?:string) {
  const focus=requestedFocus===documentFocus.key?documentFocus.key:undefined;
  return 'comparison:'+target.split(',').sort().join(',')+(focus?'#'+focus:'');
}

export function savedComparisonHref(target:string,requestedFocus?:string){
  const focus=requestedFocus===documentFocus.key?documentFocus.key:undefined;
  return '/compare?ids='+target.split(',').map(encodeURIComponent).join(',')+(focus?'&focus='+focus+'#'+focus:'');
}

export function savedComparisonOrder(target:string,title:string,toolName:(id:string)=>string|undefined) {
  const ids=target.split(',');
  if(ids.length<2||ids.length>3||comparisonBookmarkKey(target)!=='comparison:'+target)return target;
  // Older bookmarks stored sorted IDs but kept the chosen order in their generated title.
  const names=title.match(/^(.*) 비교$/)?.[1].split(' · ');
  if(!names||names.length!==ids.length)return target;
  const byName=new Map(ids.map(id=>[toolName(id),id]));
  const ordered=names.map(name=>byName.get(name));
  return ordered.every(id=>id!==undefined)&&new Set(ordered).size===ids.length?ordered.join(','):target;
}
