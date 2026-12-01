import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';

const bookmark=(h,target,title)=>h.call(h.workspace.POST,{
  action:'save',kind:'saved',ifAbsent:true,target:'comparison:'+target,
  payload:{type:'comparison',target,title},
});
const status=(h,target)=>h.workspace.GET(new Request('https://example.invalid/api/workspace?comparison='+encodeURIComponent(target)));

test('PDF and general bookmarks retain separate status, first order and notes, including older editors',async()=>{
  const h=harness();
  const make=(target,focus)=>h.call(h.workspace.POST,{action:'save',kind:'saved',ifAbsent:true,
    payload:{type:'comparison',target,title:target+(focus?' PDF 분석 비교':' 비교'),focus}});
  const check=async(target,focus)=> (await h.workspace.GET(new Request('https://example.invalid/api/workspace?comparison='+target+(focus?'&focus='+focus:'')))).json();
  const first=await make('claude,chatgpt','documents');
  assert.equal((await check('chatgpt,claude')).saved,false);
  assert.equal((await check('chatgpt,claude','documents')).saved,true);
  const race=await Promise.all([make('chatgpt,claude','documents'),make('chatgpt,claude'),make('claude,chatgpt')]);
  assert.equal(race.filter(r=>!r.data.alreadyExists).length,1);
  const id=first.data.record.id;
  const changed=await h.save('saved',{type:'comparison',target:'chatgpt,claude',title:first.data.record.payload.title,note:'남겨 둔 메모'},id);
  assert.equal(changed.status,200);
  assert.equal((await make('chatgpt,claude','documents')).data.record.payload.note,'남겨 둔 메모');
  const mine=(await(await h.workspace.GET()).json()).records;
  assert.equal(mine.length,2);
  assert.equal(mine.find(r=>r.id===id).payload.target,'claude,chatgpt');
  assert.equal(mine.find(r=>r.id===id).payload.focus,'documents');
  assert.equal((await make('cursor,github-copilot','documents')).status,400);
  assert.equal((await make('chatgpt,claude','unknown')).status,400);
  h.user({userId:'beta',fullName:'Alpha'});
  assert.deepEqual(await check('claude,chatgpt','documents'),{saved:false});
  assert.equal((await make('chatgpt,claude','documents')).data.alreadyExists,undefined);
});

test('a comparison keeps its first saved order while all permutations share one bookmark',async()=>{
  const h=harness();
  const attempts=await Promise.all([
    bookmark(h,'notion,gemini,claude','Notion · Gemini · Claude 비교'),
    bookmark(h,'claude,notion,gemini','Claude · Notion · Gemini 비교'),
  ]);
  assert.ok(attempts.every(r=>r.status===200));
  const inserted=attempts.find(r=>!r.data.alreadyExists).data.record;
  assert.equal(attempts.filter(r=>r.data.alreadyExists).length,1);
  assert.equal(inserted.target,'comparison:claude,gemini,notion');
  assert.equal(attempts[0].data.record.id,attempts[1].data.record.id);
  assert.ok(['notion,gemini,claude','claude,notion,gemini'].includes(inserted.payload.target));
  const list=await(await h.workspace.GET()).json();
  assert.equal(list.records.filter(r=>r.kind==='saved').length,1);
  assert.equal(list.records[0].payload.target,inserted.payload.target);
  assert.equal(list.records[0].payload.title,inserted.payload.title);
  assert.equal((await(await status(h,'gemini,notion,claude')).json()).saved,true);
});

test('bookmark status discloses only a boolean for the authenticated owner',async()=>{
  const h=harness();
  await bookmark(h,'notion,gemini','Notion · Gemini 비교');
  let response=await status(h,'gemini,notion');
  assert.deepEqual(await response.json(),{saved:true});
  assert.match(response.headers.get('cache-control'),/private, no-store/);
  h.user({userId:'beta',fullName:'Alpha'});
  assert.deepEqual(await(await status(h,'gemini,notion')).json(),{saved:false});
  await bookmark(h,'gemini,notion','Gemini · Notion 비교');
  h.user(null);
  assert.equal((await status(h,'notion,gemini')).status,401);
  h.user({userId:'alpha',fullName:'Alpha'});
  const mine=(await(await h.workspace.GET()).json()).records;
  assert.equal(mine.length,1);
  assert.equal(mine[0].payload.target,'notion,gemini');
});

test('legacy sorted IDs recover order only from a matching old generated title',async()=>{
  const h=harness();
  const row=await h.save('saved',{type:'comparison',target:'gemini,notion',title:'Notion · Gemini 비교',note:'직접 적은 메모'},undefined,'comparison:gemini,notion');
  assert.equal(row.status,200);
  const record=(await(await h.workspace.GET()).json()).records[0];
  assert.equal(record.payload.target,'notion,gemini');
  assert.equal(record.payload.note,'직접 적은 메모');
  assert.equal(h.record(record.id).target,'gemini,notion');
  const {savedComparisonOrder}=h.load('lib/saved-comparison.ts');
  const names=id=>({gemini:'Gemini',notion:'Notion'}[id]);
  assert.equal(savedComparisonOrder('gemini,notion','바뀐 제품명 · Gemini 비교',names),'gemini,notion');
  assert.equal(savedComparisonOrder('gemini,notion','Gemini · Gemini 비교',names),'gemini,notion');
  assert.equal(savedComparisonOrder('notion,gemini','나중에 바꾼 제목',names),'notion,gemini');
});

test('PDF bookmarks follow the source-backed visible rows in one, two and three-tool comparisons',async()=>{
  const h=harness();
  const {supportedComparisonFocus}=h.load('lib/comparison-features');
  const {findTool}=h.load('lib/catalog');
  const {savedComparisonHref}=h.load('lib/saved-comparison');
  for(const [ids,hasDocuments] of [
    ['chatgpt',true],['claude',true],['chatgpt,cursor',true],['chatgpt,claude,notion',true],
    ['chatgpt,gemini',false],['chatgpt,claude,gemini',false],['cursor,github-copilot',false],
  ]){
    assert.equal(supportedComparisonFocus(ids.split(',').map(findTool),'documents'),hasDocuments?'documents':undefined,ids);
    if(!ids.includes(','))continue;
    const response=await h.workspace.GET(new Request('https://example.invalid/api/workspace?comparison='+ids+'&focus=documents'));
    assert.equal(response.status,hasDocuments?200:400,ids);
    if(hasDocuments){
      const saved=await h.call(h.workspace.POST,{action:'save',kind:'saved',ifAbsent:true,payload:{type:'comparison',target:ids,title:'PDF 분석 비교',focus:'documents'}});
      assert.equal(saved.status,200);
      assert.equal(savedComparisonHref(ids,saved.data.record.payload.focus),'/compare?ids='+ids+'&focus=documents#documents');
    }
  }
  assert.equal(savedComparisonHref('claude,chatgpt','unknown'),'/compare?ids=claude,chatgpt');
  const duplicate=await h.workspace.GET(new Request('https://example.invalid/api/workspace?comparison=chatgpt,claude&focus=documents&focus=unknown'));
  assert.equal(duplicate.status,400);
});
