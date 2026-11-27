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
function draftValues(value:unknown):Partial<CommunityDraft>|null{
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const data=value as Record<string,unknown>;
  const draft:Partial<CommunityDraft>={};
  for(const field of ['toolId','author','title','body','task','plan','usedAt'] as const){
    if(typeof data[field]==='string')draft[field]=data[field];
  }
  if(typeof data.kind==='string'&&kinds.includes(data.kind))draft.kind=data.kind;
  if(typeof data.affiliation==='string'&&['none','maker','sponsored'].includes(data.affiliation))draft.affiliation=data.affiliation;
  if(data.ratings&&typeof data.ratings==='object'&&!Array.isArray(data.ratings)){
    draft.ratings={};
    for(const axis of axes){
      const rating=(data.ratings as Record<string,unknown>)[axis];
      if(typeof rating==='number'&&Number.isInteger(rating)&&rating>=1&&rating<=5)draft.ratings[axis]=rating;
    }
  }
  return draft;
}
export function readCommunityDraft(storage:DraftStorage,key:string):Partial<CommunityDraft>|null{
  try{
    const raw=storage().getItem(key);
    return raw?draftValues(JSON.parse(raw)):null;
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

type Handoff={id:string;draft:DraftValues};
type DraftState={saved:DraftValues|null;pending:Handoff[]};
type Tab=ReturnType<TabStorage>;

function memberDraftState(tab:Tab,key:string):DraftState{
  const raw=tab.getItem(key);
  const value=raw?JSON.parse(raw):null;
  const saved=draftValues(value);
  if(saved&&Array.isArray(value.handoffs)){
    const pending=value.handoffs.map((entry:Handoff)=>{
      const draft=draftValues(entry?.draft);
      if(!draft||typeof entry.id!=='string')throw Error('Unreadable draft handoff');
      return {id:entry.id,draft};
    });
    return {saved,pending};
  }
  // The previous format kept one unresolved transfer separately under this account's key.
  const legacy=tab.getItem(key+':incoming');
  const previous=legacy?draftValues(JSON.parse(legacy)):null;
  return {saved,pending:previous?[{id:'previous',draft:previous}]:[]};
}

function writeMemberState(tab:Tab,key:string,state:DraftState){
  // A choice and its remaining alternatives must survive or fail together on a quota error.
  tab.setItem(key,JSON.stringify({...state.saved,handoffs:state.pending}));
  tab.removeItem(key+':incoming');
}

function draftView(state:DraftState,transferFailed=false,storageUnavailable=false){
  const next=state.pending[0];
  return {saved:state.saved,incoming:next?.draft??null,incomingId:next?.id??null,pendingCount:state.pending.length,transferFailed,storageUnavailable};
}

export function restoreCommunityDraft(storage:TabStorage,context:string,owner:string|null,token:string|null){
  const key=scopedCommunityDraftKey(context,owner);
  if(!owner)return draftView({saved:readCommunityDraft(storage,key),pending:[]});
  let state:DraftState={saved:null,pending:[]};
  try{
    const tab=storage();
    state=memberDraftState(tab,key);
    const guestKey=scopedCommunityDraftKey(context,null);
    const transfer=token&&tab.getItem(guestKey+':login')===token;
    const guest=transfer?readCommunityDraft(()=>tab,guestKey):null;
    if(guest||(!state.saved&&state.pending.length)){
      const pending=[...state.pending];
      if(guest&&token&&!pending.some(entry=>entry.id===token))pending.push({id:token,draft:guest});
      const next={saved:state.saved??pending.shift()!.draft,pending};
      writeMemberState(tab,key,next);
      state=next;
      if(guest){
        tab.removeItem(guestKey);
        tab.removeItem(guestKey+':login');
      }
    }
    return draftView(state);
  }catch{return draftView(state,!!token||state.pending.length>0,true);}
}

export function resolveCommunityDraft(storage:TabStorage,key:string,expectedId:string,useIncoming:boolean){
  try{
    const tab=storage();
    const {saved,pending}=memberDraftState(tab,key);
    const [incoming,...remaining]=pending;
    if(!incoming||incoming.id!==expectedId)return null;
    const next={saved:useIncoming?incoming.draft:saved,pending:remaining};
    writeMemberState(tab,key,next);
    return draftView(next);
  }catch{return null;}
}
