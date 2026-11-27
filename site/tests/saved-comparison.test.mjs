import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';

const bookmark=(h,target,title)=>h.call(h.workspace.POST,{
  action:'save',kind:'saved',ifAbsent:true,target:'comparison:'+target,
  payload:{type:'comparison',target,title},
});
const status=(h,target)=>h.workspace.GET(new Request('https://example.invalid/api/workspace?comparison='+encodeURIComponent(target)));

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
