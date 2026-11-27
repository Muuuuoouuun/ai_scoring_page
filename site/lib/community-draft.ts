export type CommunityDraft={kind:string;toolId:string;author:string;title:string;body:string;task:string;plan:string;usedAt:string;affiliation:string;ratings:Record<string,number>};
type DraftContext={postId?:string;parentId?:string;toolId?:string;kind?:string};
type DraftStorage=()=>Pick<Storage,'getItem'|'setItem'>;
export const communitySessionEvent='ais:community:draft-session';
const kinds=['review','question','discussion','feature','reply'];
const axes=['quality','efficiency','korean','value','workflow'];

// This identifies the thread or tool. Legacy values stored at this unscoped key have no verifiable owner.
export function communityDraftKey({postId,parentId,toolId}:DraftContext){
  return 'ais-draft-'+(postId||parentId||toolId||'new');
}
export function communityDraftReturn({parentId,toolId,kind}:DraftContext,feed?:URLSearchParams){
  if(parentId){
    const url='/community/'+encodeURIComponent(parentId)+'?write=reply';
    const reply=feed?.get('reply');
    return reply?url+'&reply='+encodeURIComponent(reply)+'#community-composer':url;
  }
  const query=new URLSearchParams({write:kind&&kinds.includes(kind)&&kind!=='reply'?kind:'discussion'});
  if(toolId)query.set('tool',toolId);
  const feedKind=feed?.get('kind');
  if(feedKind&&kinds.includes(feedKind)&&feedKind!=='reply')query.set('kind',feedKind);
  if(feed?.get('sort')==='popular')query.set('sort','popular');
  return '/community?'+query;
}
export function communityReadingUrl(href:string){
  const url=new URL(href);
  if(url.searchParams.has('write')){
    url.searchParams.delete('write');
    url.searchParams.delete('topic');
  }
  url.searchParams.delete('resumeDraft');
  if(url.hash==='#community-composer'){
    const reply=url.searchParams.get('reply');
    url.hash=url.pathname.replace(/\/$/,'')==='/community'?'':reply?'reply-'+encodeURIComponent(reply):'replies';
  }
  return url;
}
export function readCommunityDraft(storage:DraftStorage,key:string):Partial<CommunityDraft>|null{
  try{
    const raw=storage().getItem(key);
    if(!raw)return null;
    const value=JSON.parse(raw);
    if(!value||typeof value!=='object'||Array.isArray(value))return null;
    const draft:Partial<CommunityDraft>={};
    for(const field of ['toolId','author','title','body','task','plan','usedAt'] as const){
      if(typeof value[field]==='string')draft[field]=value[field];
    }
    if(kinds.includes(value.kind))draft.kind=value.kind;
    if(['none','maker','sponsored'].includes(value.affiliation))draft.affiliation=value.affiliation;
    if(value.ratings&&typeof value.ratings==='object'&&!Array.isArray(value.ratings)){
      draft.ratings={};
      for(const axis of axes){
        const rating=value.ratings[axis];
        if(Number.isInteger(rating)&&rating>=1&&rating<=5)draft.ratings[axis]=rating;
      }
    }
    return draft;
  }catch{return null;}
}
export function writeCommunityDraft(storage:DraftStorage,key:string,value:Partial<CommunityDraft>){
  try{storage().setItem(key,JSON.stringify(value));return true;}catch{return false;}
}

type TabStorage=()=>Pick<Storage,'getItem'|'setItem'|'removeItem'>;
type DraftValues=Partial<CommunityDraft>;
export function scopedCommunityDraftKey(context:string,owner:string|null){
  return 'ais:community:draft:2:'+JSON.stringify([owner,context]);
}

export function prepareGuestDraftLogin(storage:TabStorage,context:string,draft:DraftValues,destination:string):string|null{
  try{
    const tab=storage();
    const key=scopedCommunityDraftKey(context,null);
    const token=crypto.randomUUID();
    if(!writeCommunityDraft(()=>tab,key,draft))return null;
    tab.setItem(key+':login',token);
    const url=new URL(destination,'https://local.invalid');
    url.searchParams.set('resumeDraft',token);
    return url.pathname+url.search+url.hash;
  }catch{return null;}
}

export function restoreCommunityDraft(storage:TabStorage,context:string,owner:string|null,token:string|null){
  const key=scopedCommunityDraftKey(context,owner);
  const saved=readCommunityDraft(storage,key);
  if(!owner)return {saved,incoming:null,transferFailed:false};
  const pendingKey=key+':incoming';
  try{
    const tab=storage();
    const guestKey=scopedCommunityDraftKey(context,null);
    if(token&&tab.getItem(guestKey+':login')===token){
      const guest=readCommunityDraft(()=>tab,guestKey);
      if(guest){
        // Stage the transfer for this account before clearing the anonymous copy.
        tab.setItem(pendingKey,JSON.stringify(guest));
        tab.removeItem(guestKey+':login');
        tab.removeItem(guestKey);
      }
    }
    const incoming=readCommunityDraft(()=>tab,pendingKey);
    if(incoming){
      if(saved&&(saved.body?.trim()||(saved.kind!=='reply'&&saved.title?.trim())||saved.task?.trim()||saved.plan?.trim()||Object.keys(saved.ratings||{}).length))return {saved,incoming,transferFailed:false};
      tab.setItem(key,JSON.stringify(incoming));
      tab.removeItem(pendingKey);
      return {saved:incoming,incoming:null,transferFailed:false};
    }
  }catch{return {saved,incoming:null,transferFailed:!!token};}
  return {saved,incoming:null,transferFailed:false};
}

export function resolveCommunityDraft(storage:TabStorage,key:string,incoming:DraftValues|null){
  try{
    const tab=storage();
    if(incoming&&!writeCommunityDraft(()=>tab,key,incoming))return false;
    tab.removeItem(key+':incoming');
    return true;
  }catch{return false;}
}
