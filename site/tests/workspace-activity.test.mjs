import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';

const stamp='2026-11-24T09:00:00.000Z';
function seed(h,id,owner,options={}){
  const {parent=null,status='published',title=id,created=stamp}=options;
  h.sql.prepare('INSERT INTO posts(id,user_id,author,kind,parent_id,title,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(id,owner,'공개 닉네임',parent?'reply':'question',parent,title,'본문 '+id,status,created,created);
}
function request(query=''){return new Request('https://example.invalid/api/workspace/activity'+query);}
function activity(h){return h.load('app/api/workspace/activity/route').GET;}

test('activity uses the authenticated owner, excludes removed content and redacts unavailable parent titles',async()=>{
  const h=harness(),get=activity(h);
  seed(h,'mine','alpha');seed(h,'theirs','other');seed(h,'hidden','alpha',{status:'hidden'});
  seed(h,'deleted-root','other',{status:'deleted',title:'비공개 원제목'});
  seed(h,'reply','alpha',{parent:'theirs'});seed(h,'orphan','alpha',{parent:'deleted-root'});
  seed(h,'other-reply','other',{parent:'mine'});seed(h,'deleted-reply','alpha',{parent:'mine',status:'deleted'});
  const response=await get(request('?user_id=other'));
  assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/private, no-store/);
  const {items,next}=await response.json();assert.equal(next,null);
  assert.deepEqual(items.map(item=>item.id),['reply','orphan','mine']);
  assert.equal(items[0].title,'theirs');assert.equal(items[0].href,'/community/theirs?reply=reply#reply-reply');
  assert.equal(items[1].title,'공개되지 않은 원글');assert.equal(items[2].href,'/community/mine');
  assert.doesNotMatch(JSON.stringify(items),/user_id|비공개 원제목|other-reply|deleted-reply/);
  h.user({userId:'unused',fullName:'unused'});assert.deepEqual((await (await get(request())).json()).items,[]);
  h.user(null);assert.equal((await get(request('?user_id=alpha'))).status,401);
});

test('activity cursor remains stable across timestamp ties and an intervening deletion',async()=>{
  const h=harness(),get=activity(h);
  for(let i=0;i<24;i++)seed(h,'p-'+String(i).padStart(2,'0'),'alpha');
  const first=await (await get(request())).json();
  assert.equal(first.items.length,20);assert.deepEqual(first.next,{created:stamp,id:'p-04'});
  h.sql.prepare("UPDATE posts SET status='deleted' WHERE id=?").run(first.next.id);
  seed(h,'new','alpha',{created:'2026-11-25T12:00:00.000Z'});
  const next=await (await get(request('?'+new URLSearchParams({before:first.next.created,id:first.next.id})))).json();
  assert.deepEqual(next.items.map(x=>x.id),['p-03','p-02','p-01','p-00']);assert.equal(next.next,null);
  assert.equal((await get(request('?id=p-04'))).status,400);
});

test('a linked older reply stays in the public, chronological reply window on SSR and API refresh',async()=>{
  const h=harness();
  seed(h,'thread','other');seed(h,'elsewhere','other');
  seed(h,'linked','alpha',{parent:'thread',created:'2026-11-23T09:00:00.000Z'});
  seed(h,'hidden','alpha',{parent:'thread',status:'hidden'});seed(h,'elsewhere-reply','alpha',{parent:'elsewhere'});
  for(let i=0;i<105;i++)seed(h,'reply-'+String(i).padStart(3,'0'),'other',{parent:'thread'});
  const {initialCommunity}=h.load('lib/community-posts');
  assert.ok(!(await initialCommunity({threadId:'thread'})).posts.some(p=>p.id==='linked'));
  const ssr=await initialCommunity({threadId:'thread',reply:'linked'});
  assert.equal(ssr.posts.length,100);assert.equal(ssr.posts[0].id,'linked');assert.equal(ssr.posts.at(-1).id,'reply-104');
  for(const target of ['linked','hidden','elsewhere-reply']){
    const p=await h.community.GET(new Request('https://example.invalid/api/community?parent=thread&reply='+target));
    const {posts}=await p.json();assert.equal(posts.some(p=>p.id===target),target==='linked');
    assert.ok(posts.every(p=>p.parent_id==='thread'&&p.status==='published'));
  }
});

test('saved timestamps and community posts use the Seoul calendar day at midnight and New Year',()=>{
  const {timestampDateLabel,dateLabel}=harness().load('lib/content.ts');
  assert.equal(timestampDateLabel('2026-11-27T14:59:59.999Z'),'2026. 11. 27');
  assert.equal(timestampDateLabel('2026-11-27T15:00:00Z'),'2026. 11. 28');
  assert.equal(timestampDateLabel('2026-11-28T01:59:45+09:00'),'2026. 11. 28');
  assert.equal(timestampDateLabel('2026-12-31T15:00:00Z'),'2027. 01. 01');
  assert.equal(timestampDateLabel(null),'게시일 미확인');
  assert.equal(dateLabel('2026-11-27'),'2026. 11. 27');
});
