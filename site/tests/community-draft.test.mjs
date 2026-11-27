import test from 'node:test';
import assert from 'node:assert/strict';
import {communityDraftKey,communityDraftReturn,communityReadingUrl,readCommunityDraft,writeCommunityDraft} from '../lib/community-draft.ts';

test('a normal tool-filter compose returns to the same open draft after login',()=>{
  const context={toolId:'claude',kind:'question'};
  const url=new URL(communityDraftReturn(context),'https://example.test');
  assert.equal(url.pathname,'/community');
  assert.equal(url.searchParams.get('write'),'question');
  assert.equal(communityDraftKey({toolId:url.searchParams.get('tool')}),communityDraftKey(context));
  assert.equal(communityDraftKey(context),'ais-draft-claude');
});
test('reply login returns to the same thread and its parent-scoped draft',()=>{
  const url=new URL(communityDraftReturn({parentId:'parent-123',toolId:'claude',kind:'review'}),'https://example.test');
  assert.equal(url.pathname,'/community/parent-123');
  assert.equal(url.searchParams.get('write'),'reply');
  assert.equal(communityDraftKey({parentId:'parent-123',toolId:'claude'}),'ais-draft-parent-123');
});
test('signing in to reply from a linked comment keeps that comment when the composer closes',()=>{
  const origin='https://example.test';
  const url=new URL(communityDraftReturn({parentId:'thread-1'},new URLSearchParams({reply:'comment-1'})),origin);
  assert.equal(url.searchParams.get('reply'),'comment-1');
  assert.equal(url.hash,'#community-composer');
  assert.equal(communityReadingUrl(url.href).href,origin+'/community/thread-1?reply=comment-1#reply-comment-1');
});
test('login restores the list filters independently of the draft type and excludes unrelated URL state',()=>{
  const feed=new URLSearchParams({kind:'review',sort:'popular',topic:'old',tool:'other'});
  const path=communityDraftReturn({toolId:'claude',kind:'question'},feed);
  assert.deepEqual(Object.fromEntries(new URL(path,'https://example.test').searchParams),{write:'question',tool:'claude',kind:'review',sort:'popular'});
  assert.equal(communityDraftReturn({parentId:'post'},feed),'/community/post?write=reply');
  assert.equal(communityDraftReturn({kind:'review'},new URLSearchParams({kind:'reply',sort:'unknown'})),'/community?write=review');
});
test('restore keeps complete review values but never carries publication consent or unrelated keys',()=>{
  const draft={kind:'review',toolId:'claude',author:'검증',title:'보존 확인',body:'초안 본문',task:'문서 작성',plan:'Free',usedAt:'2026-09-12',affiliation:'none',ratings:{quality:4,korean:5}};
  const values=new Map();
  const storage=()=>({getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)});
  assert.equal(writeCommunityDraft(storage,'draft',draft),true);
  assert.deepEqual(readCommunityDraft(storage,'draft'),draft);
  values.set('draft',JSON.stringify({...draft,consent:true,publicConsent:true,unrelated:'ignored'}));
  assert.deepEqual(readCommunityDraft(storage,'draft'),draft);
});
test('blocked storage is a recoverable result so the form can stop a lossy login navigation',()=>{
  const unavailable=()=>{throw new Error('SecurityError');};
  assert.equal(readCommunityDraft(unavailable,'draft'),null);
  assert.equal(writeCommunityDraft(unavailable,'draft',{body:'unsent'}),false);
  assert.equal(writeCommunityDraft(()=>({setItem(){throw new Error('QuotaExceededError');}}),'draft',{body:'unsent'}),false);
});
test('malformed drafts cannot replace controlled string values with null or objects',()=>{
  for(const value of ['{','null','[]','3','"text"'])assert.equal(readCommunityDraft(()=>({getItem:()=>value}),'draft'),null);
  assert.deepEqual(readCommunityDraft(()=>({getItem:()=>JSON.stringify({body:null,title:{bad:true},author:'kept',ratings:{quality:0,korean:5,workflow:'4'}})}),'draft'),{author:'kept',ratings:{korean:5}});
});

test('closing a composer keeps the reading context without a write deep link',()=>{
  const origin='https://example.test';
  const read=path=>communityReadingUrl(origin+path).href.slice(origin.length);
  assert.equal(read('/community/post?write=reply#community-composer'),'/community/post#replies');
  assert.equal(read('/community/post?reply=r1&write=reply#community-composer'),'/community/post?reply=r1#reply-r1');
  assert.equal(read('/community/post?reply=r1&write=reply#reply-r1'),'/community/post?reply=r1#reply-r1');
  assert.equal(read('/community/post?reply=r1#reply-r1'),'/community/post?reply=r1#reply-r1');
  assert.equal(read('/community?tool=claude&kind=question&sort=popular&topic=starter&write=review#community-composer'),'/community?tool=claude&kind=question&sort=popular');
});

test('scoped drafts isolate equally named accounts, guests and unattributed legacy data',async()=>{
  const {scopedCommunityDraftKey,restoreCommunityDraft}=await import('../lib/community-draft.ts');
  const values=new Map();
  const tab=()=>({getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)});
  for(const context of ['ais-draft-new','ais-draft-claude','ais-draft-reply-thread']){
    writeCommunityDraft(tab,context,{body:'unattributed legacy draft'});
    const a=scopedCommunityDraftKey(context,'account-A'),b=scopedCommunityDraftKey(context,'account-B');
    writeCommunityDraft(tab,a,{body:'first account',author:'Same public name'});
    assert.equal(restoreCommunityDraft(tab,context,null,null).saved,null);
    assert.equal(restoreCommunityDraft(tab,context,'account-B',null).saved,null);
    writeCommunityDraft(tab,b,{body:'second account',author:'Same public name'});
    assert.equal(restoreCommunityDraft(tab,context,'account-A',null).saved.body,'first account');
    assert.equal(restoreCommunityDraft(tab,context,'account-B',null).saved.body,'second account');
    assert.equal(restoreCommunityDraft(tab,context,null,null).saved,null);
  }
});

test('only an explicit contextual sign-in return transfers a guest draft once, before consent',async()=>{
  const {scopedCommunityDraftKey,restoreCommunityDraft,prepareGuestDraftLogin}=await import('../lib/community-draft.ts');
  const m=new Map();const tab=()=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
  const context=communityDraftKey({parentId:'thread'});
  const draft={kind:'reply',body:'guest reply',author:'',publicConsent:true};
  const href=prepareGuestDraftLogin(tab,context,draft,'/community/thread?write=reply&reply=chosen#community-composer');
  const url=new URL(href,'https://test.invalid'),token=url.searchParams.get('resumeDraft');
  assert.ok(token);assert.equal(url.searchParams.get('reply'),'chosen');assert.equal(url.hash,'#community-composer');
  assert.equal(restoreCommunityDraft(tab,context,'acct',null).saved,null);
  assert.equal(restoreCommunityDraft(tab,context,'acct','wrong token').saved,null);
  assert.equal(restoreCommunityDraft(tab,'other','acct',token).saved,null);
  assert.deepEqual(restoreCommunityDraft(tab,context,'acct',token).saved,{kind:'reply',body:'guest reply',author:''});
  assert.equal(restoreCommunityDraft(tab,context,null,null).saved,null);
  assert.equal(restoreCommunityDraft(tab,context,'other',token).saved,null);
  assert.ok(m.has(scopedCommunityDraftKey(context,'acct')));
});

test('colliding guest and member drafts wait for an explicit choice and survive reload',async()=>{
  const {scopedCommunityDraftKey,restoreCommunityDraft,prepareGuestDraftLogin,resolveCommunityDraft}=await import('../lib/community-draft.ts');
  for(const replace of [true,false]){
    const m=new Map();const tab=()=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
    const context='ais-draft-new',key=scopedCommunityDraftKey(context,'member');
    writeCommunityDraft(tab,key,{title:'existing',body:'member text'});
    const to=prepareGuestDraftLogin(tab,context,{title:'fresh',body:'guest text'},'/community?write=question');
    const token=new URL(to,'https://test.invalid').searchParams.get('resumeDraft');
    const state=restoreCommunityDraft(tab,context,'member',token);
    assert.equal(state.saved.body,'member text');assert.equal(state.incoming.body,'guest text');
    assert.deepEqual(restoreCommunityDraft(tab,context,'member',null),state);
    assert.equal(restoreCommunityDraft(tab,context,'other',token).incoming,null);
    assert.ok(resolveCommunityDraft(tab,key,state.incomingId,replace));
    const resolved=restoreCommunityDraft(tab,context,'member',null);
    assert.equal(resolved.saved.body,replace?'guest text':'member text');assert.equal(resolved.incoming,null);
  }
});

test('a failed handoff retains the original guest draft and can be retried',async()=>{
  const {scopedCommunityDraftKey,restoreCommunityDraft,prepareGuestDraftLogin}=await import('../lib/community-draft.ts');
  const m=new Map();let fail=false;
  const context='ais-draft-new',memberKey=scopedCommunityDraftKey(context,'member');
  const tab=()=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(fail&&k.startsWith(memberKey))throw Error('quota');m.set(k,v);},removeItem:k=>m.delete(k)});
  const to=prepareGuestDraftLogin(tab,context,{body:'unsent'},'/community?write=discussion');
  const token=new URL(to,'https://test.invalid').searchParams.get('resumeDraft');
  fail=true;assert.equal(restoreCommunityDraft(tab,context,'member',token).transferFailed,true);
  assert.equal(restoreCommunityDraft(tab,context,null,null).saved.body,'unsent');
  fail=false;assert.equal(restoreCommunityDraft(tab,context,'member',token).saved.body,'unsent');
});

test('successive sign-in drafts stay in order through deferral, stale clicks and both choices',async()=>{
  const {scopedCommunityDraftKey,restoreCommunityDraft,prepareGuestDraftLogin,resolveCommunityDraft}=await import('../lib/community-draft.ts');
  for(const keepFirst of [true,false])for(const keepSecond of [true,false]){
    const values=new Map(),context='ais-draft-new',key=scopedCommunityDraftKey(context,'A');
    const tab=()=>({getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)});
    writeCommunityDraft(tab,key,{title:'member'});
    const send=title=>{
      const href=prepareGuestDraftLogin(tab,context,{title},'/community?write=question');
      return restoreCommunityDraft(tab,context,'A',new URL(href,'https://example.test').searchParams.get('resumeDraft'));
    };
    const first=send('first'),both=send('second');
    assert.equal(both.pendingCount,2);assert.equal(both.incoming.title,'first');
    assert.equal(both.incomingId,first.incomingId);
    assert.deepEqual(restoreCommunityDraft(tab,context,'A',null),both);
    for(const other of [null,'B'])assert.equal(restoreCommunityDraft(tab,context,other,null).pendingCount,0);
    const next=resolveCommunityDraft(tab,key,both.incomingId,!keepFirst);
    assert.equal(next.saved.title,keepFirst?'member':'first');assert.equal(next.incoming.title,'second');
    assert.equal(resolveCommunityDraft(tab,key,both.incomingId,true),null);
    assert.deepEqual(restoreCommunityDraft(tab,context,'A',null),next);
    const done=resolveCommunityDraft(tab,key,next.incomingId,!keepSecond);
    assert.equal(done.saved.title,keepSecond?next.saved.title:'second');assert.equal(done.pendingCount,0);
  }
});

test('previously deferred draft migrates in order and quota failures leave all originals available',async()=>{
  const {scopedCommunityDraftKey,restoreCommunityDraft,prepareGuestDraftLogin,resolveCommunityDraft}=await import('../lib/community-draft.ts');
  const values=new Map(),context='ais-draft-thread',key=scopedCommunityDraftKey(context,'A');
  let fail=false;
  const tab=()=>({getItem:k=>values.get(k)??null,setItem:(k,v)=>{if(fail&&k===key)throw Error('quota');values.set(k,v);},removeItem:k=>values.delete(k)});
  writeCommunityDraft(tab,key,{affiliation:'maker',usedAt:'2026-11-28'});
  writeCommunityDraft(tab,key+':incoming',{body:'deferred in old release',publicConsent:true});
  const href=prepareGuestDraftLogin(tab,context,{body:'new guest'},'/community/thread?write=reply');
  const nonce=new URL(href,'https://example.test').searchParams.get('resumeDraft');
  const before=new Map(values);
  fail=true;assert.equal(restoreCommunityDraft(tab,context,'A',nonce).transferFailed,true);assert.deepEqual(values,before);
  fail=false;const both=restoreCommunityDraft(tab,context,'A',nonce);
  assert.equal(both.pendingCount,2);assert.deepEqual(both.incoming,{body:'deferred in old release'});
  assert.equal(both.saved.affiliation,'maker');assert.equal(values.has(key+':incoming'),false);
  const stored=new Map(values);fail=true;
  assert.equal(resolveCommunityDraft(tab,key,both.incomingId,true),null);
  assert.equal(resolveCommunityDraft(tab,key,both.incomingId,false),null);
  assert.deepEqual(values,stored);
  fail=false;const next=resolveCommunityDraft(tab,key,both.incomingId,true);
  assert.equal(next.saved.body,'deferred in old release');assert.equal(next.incoming.body,'new guest');
});

test('an unavailable tab store permits an ordinary member post but blocks a lossy login transfer',async()=>{
  const {restoreCommunityDraft}=await import('../lib/community-draft.ts');
  const blocked=()=>{throw Error('unavailable');};
  const direct=restoreCommunityDraft(blocked,'ais-draft-new','A',null);
  assert.equal(direct.transferFailed,false);
  assert.equal(direct.storageUnavailable,true);
  assert.equal(restoreCommunityDraft(blocked,'ais-draft-new','A','waiting').transferFailed,true);
});
