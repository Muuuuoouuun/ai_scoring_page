import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {harness} from './api-harness.mjs';

test('service ranking filters the eligible catalog before the limit while the general ranking keeps all kinds',async()=>{
  const now='2026-11-28T05:00:00.000Z';
  const h=harness(undefined,{now:()=>now});
  const get=h.load('app/api/ranking/route.ts').GET;
  const review=h.sql.prepare('INSERT INTO posts(id,user_id,author,kind,tool_id,title,body,status,task,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
  let index=0;
  function add(tool,author,{date=now,kind='review',status='published',task='문서'}={}){
    review.run('ranking-case-'+(++index),author,'작성자',kind,tool,'제목','본문',status,task,date,date);
  }
  const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url),'utf-8'));
  const model=catalog.find(tool=>tool.kind==='model').id;
  for(const author of ['a','b','c'])add(model,author);
  for(let i=0;i<32;i++)add('000-old-'+i,'a');
  add('notion','a');add('notion','b');add('chatgpt','a');add('chatgpt','a');
  add('chatgpt','b',{date:'2026-11-12T05:00:00.000Z',task:'개발'});
  add('chatgpt','c',{kind:'question'});add('chatgpt','d',{status:'deleted'});

  const query=async params=>(await (await get(new Request('https://example.invalid/api/ranking?'+params))).json());
  const general=await query('days=7');
  assert.equal(general.ranking.length,30);
  assert.equal(general.ranking[0].tool_id,model);
  assert(!general.ranking.some(row=>row.tool_id==='chatgpt'));
  const scoped=await query('scope=services&days=7');
  assert.deepEqual(scoped.ranking,[{tool_id:'notion',participants:2},{tool_id:'chatgpt',participants:1}]);
  const older=await query('scope=services&days=30&task='+encodeURIComponent('개발'));
  assert.equal(older.days,30);
  assert.deepEqual(older.ranking,[{tool_id:'chatgpt',participants:1}]);
});
