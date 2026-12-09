import assert from 'node:assert/strict';
import test from 'node:test';
import {harness} from './api-harness.mjs';

test('a saved service announcement reopens its own issue after a newer one appears',async()=>{
  const h=harness();
  const {officialNotes}=h.load('lib/official-notes.ts');
  const {findTool}=h.load('lib/catalog.ts');
  const old=officialNotes('claude').updates.find(update=>update.id==='claude-2026-11-24-connector-files');
  const current=findTool('claude').latestUpdate;
  const legacy={type:'news',target:'claude',title:old.title,note:'다시 읽을 파일 전송 조건'};
  h.sql.prepare("INSERT INTO private_records(id,user_id,kind,target,payload,created_at,updated_at) VALUES('legacy','alpha','saved','news:claude',?,?,?)")
    .run(JSON.stringify(legacy),'2026-11-24T00:00:00Z','2026-11-24T00:00:00Z');
  const save=title=>h.call(h.workspace.POST,{action:'save',kind:'saved',target:'news:claude',ifAbsent:true,payload:{type:'news',target:'claude',title}});
  const previous=await save(old.title);
  assert.equal(previous.data.alreadyExists,true);
  assert.equal(previous.data.record.id,'legacy');
  assert.equal(h.record('legacy').note,legacy.note);
  const copies=await Promise.all([save(current.title),save(current.title)]);
  assert.ok(copies.every(r=>r.status===200));
  assert.equal(copies.filter(r=>r.data.alreadyExists).length,1);
  assert.equal(copies[0].data.record.id,copies[1].data.record.id);
  const list=(await(await h.workspace.GET()).json()).records;
  assert.equal(list.length,2);
  assert.equal(list.find(r=>r.id==='legacy').payload.target,'claude#'+old.id);
  assert.equal(list.find(r=>r.id!=='legacy').payload.target,'claude#'+current.id);
  assert.deepEqual(h.record('legacy'),legacy);
  h.user({userId:'beta',fullName:'Beta'});
  assert.equal((await(await h.workspace.GET()).json()).records.length,0);
  const mine=await save(old.title);
  assert.notEqual(mine.data.record.id,'legacy');
  assert.equal(mine.data.record.payload.target,'claude#'+old.id);
});

test('news status checks the exact issue and the matching legacy title only for the signed-in owner',async()=>{
  const h=harness();
  const {findTool}=h.load('lib/catalog.ts');
  const {officialNotes}=h.load('lib/official-notes.ts');
  const service='grok-build';
  const current=findTool(service).latestUpdate;
  const september=officialNotes(service).updates.find(issue=>issue.publishedAt==='2026-09-16');
  const status=(tool,issue)=>h.workspace.GET(new Request('https://example.invalid/api/workspace?'+new URLSearchParams({news:tool,issue})));
  const legacy={type:'news',target:service,title:september.title,note:'다시 읽을 부분'};
  h.sql.prepare("INSERT INTO private_records(id,user_id,kind,target,payload,created_at,updated_at) VALUES('legacy','alpha','saved',?,?,?,?)")
    .run('news:'+service,JSON.stringify(legacy),'2026-09-16T09:00:00Z','2026-09-16T09:00:00Z');

  const initial=await status(service,current.id);
  assert.match(initial.headers.get('cache-control'),/private, no-store/);
  assert.deepEqual(await initial.json(),{saved:false});
  assert.deepEqual(await(await status(service,september.id)).json(),{saved:true});
  assert.equal((await status('vercel',current.id)).status,400);
  assert.equal((await status(service,'')).status,400);
  assert.equal((await status('missing-service',current.id)).status,400);
  const payload={type:'news',target:service,title:current.title};
  const first=await h.call(h.workspace.POST,{action:'save',kind:'saved',target:'news:'+service,ifAbsent:true,payload});
  assert.equal(first.status,200);
  assert.deepEqual(await(await status(service,current.id)).json(),{saved:true});

  h.user({userId:'beta',fullName:'Beta'});
  assert.deepEqual(await(await status(service,current.id)).json(),{saved:false});
  assert.deepEqual(await(await status(service,september.id)).json(),{saved:false});
  h.user(null);
  assert.equal((await status(service,current.id)).status,401);
  h.user({userId:'alpha',fullName:'Alpha'});
  await h.call(h.workspace.POST,{action:'delete',kind:'saved',id:first.data.record.id});
  assert.deepEqual(await(await status(service,current.id)).json(),{saved:false});
  assert.deepEqual(await(await status(service,september.id)).json(),{saved:true});
  assert.deepEqual(h.record('legacy'),legacy);
});

test('a historical anchor with the current title shares its canonical bookmark and keeps legacy notes',async()=>{
  const h=harness();
  const {officialNotes,savedNewsTarget}=h.load('lib/official-notes.ts');
  const {findTool}=h.load('lib/catalog.ts');
  for(const id of ['slack','adobe-firefly','grok-4-7','grok-team-bots']){
    const current=findTool(id).latestUpdate;
    const alias=officialNotes(id).updates.find(issue=>issue.id!==current.id&&issue.title===current.title);
    assert.ok(alias,id);
    const canonical=savedNewsTarget(id,alias.title);
    assert.equal(canonical,id+'#'+current.id);
    const payload={type:'news',target:id,title:alias.title,note:'기존 기사 메모'};
    h.sql.prepare("INSERT INTO private_records(id,user_id,kind,target,payload,created_at,updated_at) VALUES(?,'alpha','saved',?,?,'2026-10-20','2026-10-20')")
      .run('old-'+id,'news:'+id,JSON.stringify(payload));
    const req=()=>new Request('https://example.invalid/api/workspace?'+new URLSearchParams({news:id,issue:canonical.split('#')[1]}));
    assert.equal((await(await h.workspace.GET(req())).json()).saved,true);
    const result=await h.call(h.workspace.POST,{action:'save',kind:'saved',ifAbsent:true,target:'news:'+id+'#'+alias.id,payload:{type:'news',target:id,title:alias.title}});
    assert.equal(result.data.alreadyExists,true);
    assert.equal(h.record('old-'+id).note,payload.note);
  }
  assert.equal((await(await h.workspace.GET()).json()).records.length,4);
  h.user({userId:'beta',fullName:'Beta'});
  assert.equal((await(await h.workspace.GET()).json()).records.length,0);
});

test('both September dots links keep the original saved issue after its December email launch',async()=>{
  const h=harness();
  const {officialNotes,savedNewsTarget}=h.load('lib/official-notes.ts');
  const tool=h.load('lib/catalog.ts').findTool('openai-dots');
  const launch=officialNotes(tool.id).updates.find(item=>item.id==='openai-dots-2026-09-29');
  assert.equal(launch.legacyAnchor,'openai-dots-2026-09-29-release');
  assert.equal(launch.checkedAt,'2026-10-22');
  assert.notEqual(tool.latestUpdate.id,launch.id);
  const target=savedNewsTarget(tool.id,launch.title);
  assert.equal(target,tool.id+'#'+launch.id);
  const saved={type:'news',target,title:launch.title,note:'첫 발표'};
  h.sql.prepare("INSERT INTO private_records(id,user_id,kind,target,payload,created_at,updated_at) VALUES('dots','alpha','saved',?,?,'2026-10-22','2026-10-22')")
    .run('news:'+target,JSON.stringify(saved));
  for(const [issue,expected] of [[launch.id,true],[tool.latestUpdate.id,false]]){
    const request=new Request('https://example.invalid/api/workspace?'+new URLSearchParams({news:tool.id,issue}));
    assert.deepEqual(await(await h.workspace.GET(request)).json(),{saved:expected});
  }
  assert.equal(h.record('dots').note,'첫 발표');
});
