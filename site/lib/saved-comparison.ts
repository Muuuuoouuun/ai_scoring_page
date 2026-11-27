export function comparisonBookmarkKey(target:string) {
  return 'comparison:'+target.split(',').sort().join(',');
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
