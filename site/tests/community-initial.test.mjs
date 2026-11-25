import assert from 'node:assert/strict';
import test from 'node:test';
import {harness} from './api-harness.mjs';

test('initial page and GET share published content, thread order and request-scoped ownership',async()=>{
  const h=harness();
  const {initialCommunity}=h.load('lib/community-posts');
  const insert=h.sql.prepare('INSERT INTO posts(id,user_id,author,kind,tool_id,parent_id,title,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
  const add=(id,owner,parent,status,date)=>insert.run(id,owner,'공개 이름',parent?'reply':'discussion','test-tool',parent,'제목','본문',status,date,date);
  add('root','private-identifier',null,'published','2026-01-01');
  add('hidden','other-owner',null,'hidden','2026-01-02');
  add('later','other-owner','root','published','2026-01-03');
  add('earlier','private-identifier','root','published','2026-01-02');
  add('moderated','other-owner','root','hidden','2026-01-04');
  const api=async query=>(await (await h.community.GET(new Request('https://example.invalid/api/community?'+query))).json()).posts;
  for(const viewer of [null,{userId:'private-identifier'}]){
    h.user(viewer);
    const initial=await initialCommunity({tool:'test-tool'});
    assert.equal(JSON.stringify(initial.posts),JSON.stringify(await api('tool=test-tool')));
    assert.equal(initial.posts.length,1);
    assert.equal(initial.posts[0].mine,!!viewer);
    assert.equal(initial.posts[0].replies,2);
    const thread=await initialCommunity({threadId:'root'});
    assert.equal(JSON.stringify(thread.parent),JSON.stringify((await api('id=root'))[0]));
    assert.equal(JSON.stringify(thread.posts),JSON.stringify(await api('parent=root')));
    assert.equal(thread.posts.map(row=>row.id).join(','),'earlier,later');
    assert.doesNotMatch(JSON.stringify([initial,thread]),/private-identifier|other-owner|user_id/);
  }
  h.sql.prepare("UPDATE posts SET status='deleted' WHERE id='root'").run();
  const deleted=await initialCommunity({threadId:'root'});
  assert.equal(deleted.parent,null);
  assert.equal(deleted.posts.length,2);
});

test('server read failure is distinguishable from an empty result and can be retried',async()=>{
  const h=harness();
  const {initialCommunity}=h.load('lib/community-posts');
  const database=h.env.DB;
  h.env.DB=undefined;
  assert.equal(await initialCommunity({tool:'unlisted'}),null);
  h.env.DB=database;
  const empty=await initialCommunity({tool:'unlisted'});
  assert.equal(empty.posts.length,0);
  assert.equal(empty.parent,null);
});
