import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {harness} from './api-harness.mjs';
import {openingSentence} from '../lib/community-excerpt.ts';

test('a mobile reading lead preserves the source sentence, dates and decimal amounts',()=>{
  const observation='2026. 12. 1. 확인한 가격은 3.5달러입니다.';
  assert.equal(openingSentence(observation+' 적용 조건은 지역별로 다릅니다.'),observation);
  assert.equal(openingSentence('녹음 파일로 슬라이드를 만들었습니다. 음질도 살펴봤습니다.'),'녹음 파일로 슬라이드를 만들었습니다.');
  assert.equal(openingSentence('문장 부호 없는 원문'),'문장 부호 없는 원문');
});

test('every listed service can show an attributed reading when it has no member review',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../data/'+name,import.meta.url),'utf8'));
  const catalog=read('catalog.json');
  const readings=read('comparison-review-reading.json');
  assert.deepEqual(readings.map(item=>item.toolId).sort(),catalog.map(tool=>tool.id).sort());
  for(const reading of readings){
    for(const key of ['title','summary','author','outlet'])assert.ok(reading[key]?.trim(),reading.toolId+' '+key);
    assert.match(reading.publishedAt,/^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new URL(reading.sourceUrl).protocol,'https:');
  }
});

function seed(h,{id,created='2026-10-01T00:00:00.000Z',parent=null,status='published',kind='discussion',tool='chatgpt',owner='alpha'}){
  h.sql.prepare('INSERT INTO posts(id,user_id,author,kind,tool_id,parent_id,title,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id,owner,'Test author',kind,tool,parent,'Test title','Test body',status,created,created);
}
async function feed(h,query=''){
  const response=await h.community.GET(new Request('https://example.invalid/api/community?'+query));
  assert.equal(response.status,200);
  return (await response.json()).posts;
}
function helpful(h,post,count){for(let n=0;n<count;n++)h.sql.prepare('INSERT INTO reactions(id,user_id,post_id,created_at) VALUES(?,?,?,?)').run(post+'-r'+n,'reactor'+n,post,'2026-10-03T00:00:00.000Z');}

test('comparison picks one published member review for each selected tool',async()=>{
  const h=harness();
  const {readCommunityPosts}=h.load('lib/community-posts');
  const pick=tool=>readCommunityPosts({tool,kind:'review',sort:'popular'},undefined,{membersOnly:true,limit:1});
  seed(h,{id:'member',kind:'review'});
  seed(h,{id:'recent',kind:'review',created:'2026-10-03'});
  seed(h,{id:'staff',kind:'review',owner:'ais:editorial',created:'2026-10-04'});
  seed(h,{id:'withdrawn',kind:'review',status:'deleted'});
  seed(h,{id:'question',kind:'question'});
  seed(h,{id:'second-tool',kind:'review',tool:'claude'});
  for(const id of ['staff','withdrawn','question'])helpful(h,id,3);
  helpful(h,'member',2);
  assert.equal((await pick('chatgpt')).map(post=>post.id).join(','),'member');
  helpful(h,'recent',2);
  assert.equal((await pick('chatgpt'))[0].id,'recent');
  assert.equal((await pick('claude'))[0].id,'second-tool');
  assert.equal((await pick('notion')).length,0);
});

test('latest and popular feeds use real reactions with deterministic date and ID tie breakers',async()=>{
  const h=harness();
 // This scenario controls every row to exercise date/ID tie breakers.
 h.sql.prepare("DELETE FROM posts WHERE user_id='ais:editorial'").run();
 seed(h,{id:'old'});seed(h,{id:'new-a',created:'2026-10-02T00:00:00.000Z'});seed(h,{id:'new-b',created:'2026-10-02T00:00:00.000Z'});
  helpful(h,'old',2);helpful(h,'new-a',1);helpful(h,'new-b',1);
  assert.deepEqual((await feed(h)).map(p=>p.id),['new-b','new-a','old']);
  const popular=await feed(h,'sort=popular');assert.deepEqual(popular.map(p=>p.id),['old','new-b','new-a']);assert.deepEqual(popular.map(p=>p.helpful),[2,1,1]);
  assert.deepEqual((await feed(h,'sort=arbitrary')).map(p=>p.id),['new-b','new-a','old']);
});

test('feed filters and published reply counts remain correct under popular ordering',async()=>{
  const h=harness();seed(h,{id:'question',kind:'question'});seed(h,{id:'other-tool',tool:'claude',kind:'question'});seed(h,{id:'other-kind'});seed(h,{id:'hidden',status:'hidden',kind:'question'});
  seed(h,{id:'reply',parent:'question',kind:'reply'});seed(h,{id:'removed-reply',parent:'question',kind:'reply',status:'deleted'});seed(h,{id:'hidden-reply',parent:'question',kind:'reply',status:'hidden'});helpful(h,'hidden',5);
  const posts=await feed(h,'sort=popular&kind=question&tool=chatgpt');assert.deepEqual(posts.map(p=>p.id),['question']);assert.equal(posts[0].replies,1);assert.equal(posts[0].helpful,0);assert.equal(posts[0].mine,true);assert.equal(Object.hasOwn(posts[0],'user_id'),false);
});

test('thread replies are oldest first, stay scoped to one parent, and survive original deletion',async()=>{
  const h=harness();seed(h,{id:'root'});seed(h,{id:'other-root'});seed(h,{id:'reply-1',parent:'root',kind:'reply'});seed(h,{id:'reply-2',parent:'root',kind:'reply',created:'2026-10-02T00:00:00.000Z'});seed(h,{id:'other-reply',parent:'other-root',kind:'reply'});seed(h,{id:'hidden',parent:'root',kind:'reply',status:'hidden'});
  assert.deepEqual((await feed(h,'parent=root&sort=popular')).map(p=>p.id),['reply-1','reply-2']);
  h.sql.prepare("UPDATE posts SET status='deleted',body='' WHERE id='root'").run();
  assert.equal((await feed(h,'id=root')).length,0);assert.deepEqual((await feed(h,'parent=root')).map(p=>p.id),['reply-1','reply-2']);
});


test('long threads retain the newest replies inside the bounded chronological window',async()=>{
  const h=harness();seed(h,{id:'root'});
  for(let n=0;n<101;n++)seed(h,{id:'reply-'+String(n).padStart(3,'0'),parent:'root',kind:'reply'});
  const replies=await feed(h,'parent=root');assert.equal(replies.length,100);assert.equal(replies[0].id,'reply-001');assert.equal(replies.at(-1).id,'reply-100');
  assert.equal((await feed(h,'id=root'))[0].replies,101);
});


test('editorial discussions open with official sources and preserve replies and moderation on migration retries',async()=>{
  const h=harness();
  const migration=readFileSync(new URL('../drizzle/0005_editorial_discussions.sql',import.meta.url),'utf8');
  const editorial=await feed(h);
  assert.equal(editorial.length,4);
  assert.deepEqual(new Set(editorial.map(post=>post.tool_id)),new Set(['notion','notebooklm','claude','github-copilot']));
  for(const post of editorial){
    assert.equal(post.editorial,true);
    assert.equal(post.kind,'discussion');
    assert.equal(post.ratings,null);
    assert.equal(post.helpful,0);
    assert.equal(post.replies,0);
    assert.equal(post.mine,false);
    assert.equal(Object.hasOwn(post,'user_id'),false);
    assert.match(post.body,/https:\/\/(www\.notion\.com|support\.google\.com|claude\.com|docs\.github\.com)\//);
  }
  const topic=editorial[0];
  const response=await h.call(h.community.POST,{
    kind:'reply',parentId:topic.id,toolId:topic.tool_id,author:'AIs 편집부',title:'답글',
    body:'별도의 사용자 계정에서 남긴 테스트 답글입니다.',publicConsent:true,
  });
  assert.equal(response.status,201);
  h.sql.exec(migration);
  const thread=await feed(h,'id='+topic.id), replies=await feed(h,'parent='+topic.id);
  assert.equal(thread[0].replies,1);
  assert.equal((await feed(h)).length,4);
  assert.equal(replies[0].id,response.data.id);
  assert.equal(replies[0].editorial,false,'a display name cannot grant editorial provenance');
  h.sql.prepare("UPDATE posts SET status='hidden' WHERE id=?").run(topic.id);
  h.sql.exec(migration);
  assert.deepEqual(await feed(h,'id='+topic.id),[]);
  assert.equal((await feed(h,'parent='+topic.id)).length,1);
});
