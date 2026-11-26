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
