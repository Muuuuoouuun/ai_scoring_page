import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {harness} from './api-harness.mjs';
const read=()=>JSON.parse(fs.readFileSync(new URL('../data/tool-editorial.json',import.meta.url),'utf8'));
test('every catalog tool has a dated official digest with sourced feature and update summaries',()=>{
 const catalog=harness().load('lib/catalog.ts').catalog,notes=read();
 assert.equal(notes.length,catalog.length);
 assert.equal(new Set(notes.map(x=>x.toolId)).size,catalog.length);
 for(const tool of catalog){
  const entry=notes.find(x=>x.toolId===tool.id);assert.ok(entry,tool.id);
  assert.match(entry.checkedAt,/^\d{4}-\d{2}-\d{2}$/);assert.ok(entry.overview);
  assert.ok(entry.sources.length>0);assert.ok(entry.features.length>=2);assert.ok(entry.updates.length>0);
  for(const feature of entry.features){assert.ok(feature.sourceUrl.startsWith('https://'));assert.ok(tool.features.some(f=>f.name===feature.name&&f.sourceUrl===feature.sourceUrl),'catalog includes '+tool.id+' '+feature.name);}
  for(const update of entry.updates){assert.ok(update.sourceUrl.startsWith('https://'));assert.ok(update.summary);assert.ok(update.publishedAt===null||/^\d{4}-\d{2}-\d{2}$/.test(update.publishedAt));assert.ok(!update.publishedAt||update.publishedAt<=entry.checkedAt,'no future publication date');}
  assert.equal(tool.latestUpdate.checkedAt,entry.checkedAt);
 }
});
test('source-specific checks leave older general pricing verification intact',()=>{
 const catalog=harness().load('lib/catalog.ts').catalog;
 assert.ok(catalog.some(t=>t.checkedAt<t.latestUpdate.checkedAt));
 for(const t of catalog){assert.equal(new Set(t.features.map(f=>f.name)).size,t.features.length);assert.ok(t.latestUpdate.id);assert.ok(t.latestUpdate.revision>=1);}
});

test('the publisher label follows each official article while previous source links remain usable',()=>{
 const {findTool}=harness().load('lib/catalog');
 const sources=[
  ['cursor','Grok','https://grok.com/news/cursor-is-now-grok-build'],
  ['grok-build','Grok','https://grok.com/news/cursor-is-now-grok-build#grok-build-tui'],
  ['grok-team-bots','Grok','https://x.ai/news/team-bots'],
  ['grok-4-7','SpaceX Super Intelligence','https://x.ai/news/grok-4-7'],
  ['grok-voice-transcribe-2','SpaceXSI Docs','https://docs.x.ai/developers/release-notes'],
 ];
 for(const [id,publisher,url] of sources){
  const {latestUpdate}=findTool(id);
  assert.equal(latestUpdate.sourcePublisher,publisher,id);
  assert.equal(latestUpdate.sourceUrl,url,id);
 }
});

test('Gemini keeps the Mac rollout and current availability sources distinct from the free Tasks release',()=>{
 const {load}=harness();
 const {officialNotes,savedNewsTarget}=load('lib/official-notes');
 const notes=officialNotes('gemini');
 const issue=id=>notes.updates.find(update=>update.id===id);
 const mac=issue('gemini-2026-11-19-mac-computer-use');
 const tasks=issue('gemini-2026-11-18-tasks-korea');
 assert.equal(mac.publishedAt,'2026-11-19');
 assert.equal(mac.conditionSource.url,'https://support.google.com/gemini/answer/18956635');
 assert.notEqual(mac.sourceUrl,mac.conditionSource.url);
 assert.match(mac.audience,/만 18세.*개인.*Plus·Pro·Ultra/);
 assert.match(mac.audience,/한국.*영어/);
 assert.equal(tasks.publishedAt,'2026-11-18');
 assert.match(tasks.audience,/한국.*무료.*순차/);
 for(const update of [mac,tasks,issue('gemini-2026-10-13-argon')]){
  assert.equal(savedNewsTarget('gemini',update.title),'gemini#'+update.id);
 }
 assert.equal(issue('gemini-2026-10-13-argon').checkedAt,'2026-10-22');
});

test('Zapier links its agent-built workflow to the launch and billing terms and preserves prior saved issues',()=>{
 const {load}=harness();
 const tool=load('lib/catalog').findTool('zapier');
 const {officialNotes,savedNewsTarget}=load('lib/official-notes');
 const notes=officialNotes(tool.id);
 const article=load('lib/profile-articles').profilePublications(notes,tool.latestUpdate).find(a=>a.id==='zapier-2026-12-01');
 const feature=load('lib/profile-features').profileFeatures(tool).find(f=>f.name==='Next Gen Zaps');
 assert.equal(article.feature,feature.name);
 assert.equal(article.sourceUrl,'https://zapier.com/blog/agent-built-zaps/');
 assert.equal(article.publishedAt,'2026-12-01');
 assert.equal(feature.sourceUrl,'https://docs.zapier.com/zaps/get-started-with-zaps');
 assert.equal(article.conditionSource.url,'https://docs.zapier.com/zaps/how-zaps-and-the-zapier-sdk-are-billed');
 for(const id of [article.id,'zapier-2026-09-28','zapier-2026-05-20']){
  const issue=notes.updates.find(update=>update.id===id);
  assert.equal(savedNewsTarget(tool.id,issue.title),'zapier#'+issue.id);
  assert.equal(issue.checkedAt,issue.id===article.id?'2026-12-02':'2026-10-22');
 }
});

test('news search keeps past announcements reachable and leads with the current issue for the service name',async()=>{
 const {load}=harness();
 const {searchPublicContent}=load('lib/public-content-search');
 const past='/news/zapier#zapier-2026-09-28';
 for(const type of ['news','all']){
  const {results}=await searchPublicContent('39개 앱 연동',type);
  const matched=results.filter(result=>result.href===past);
  assert.equal(matched.length,1);
  assert.match(matched[0].meta,/2026-09-28/);
 }
 const {results}=await searchPublicContent('Zapier','news');
 const issues=results.filter(result=>result.href.split('#')[0]==='/news/zapier');
 assert.equal(issues[0].href,'/news/zapier');
 assert.ok(issues.some(result=>result.href===past));
 assert.equal(new Set(issues.map(result=>result.id)).size,issues.length);
 const slack=load('lib/catalog').findTool('slack');
 const sameStory=await searchPublicContent(slack.latestUpdate.title,'news');
 assert.deepEqual(Array.from(sameStory.results.filter(result=>result.title===slack.latestUpdate.title),result=>result.href),['/news/slack']);
});

test('Gemini Notebook connects its dashboard to creation and sharing permissions while retaining the slide article',async()=>{
 const {load}=harness();
 const tool=load('lib/catalog').findTool('notebooklm');
 const {officialNotes,savedNewsTarget}=load('lib/official-notes');
 const {profileFeatures,featureOutcome}=load('lib/profile-features');
 const {profilePublications}=load('lib/profile-articles');
 const notes=officialNotes(tool.id),current=tool.latestUpdate;
 const dashboard=profileFeatures(tool).find(f=>f.name==='자료 기반 대시보드');
 const dashboardId='notebooklm-2026-11-16-interactive-sites';
 const article=profilePublications(notes,current).find(item=>item.id===dashboardId);
 assert.equal(article.publishedAt,'2026-11-16');
 assert.equal(article.feature,dashboard.name);
 assert.equal(featureOutcome(tool,dashboard),'내 자료로 대시보드 만들기');
 assert.equal(dashboard.sourceUrl,article.conditionSource.url);
 assert.match(dashboard.condition,/만 18세.*편집 권한/);
 assert.match(article.rollout,/개인 계정.*전체 노트북/);
 const october=notes.updates.find(u=>u.id==='notebooklm-2026-10-19-co-create');
 assert.equal(october.checkedAt,'2026-10-22');
 assert.equal(savedNewsTarget(tool.id,october.title),'notebooklm#'+october.id);
 const {searchPublicContent}=load('lib/public-content-search');
 const search=await searchPublicContent('대시보드','news');
 assert.ok(search.results.some(r=>r.title===article.title&&r.href==='/news/notebooklm#'+dashboardId));
});

test('Perplexity distinguishes citations on the web from Multiagent access and preserves the October bookmark',()=>{
 const {load}=harness();
 const tool=load('lib/catalog').findTool('perplexity');
 const {officialNotes,savedNewsTarget}=load('lib/official-notes');
 const notes=officialNotes('perplexity'),current=tool.latestUpdate;
 const article=notes.updates.find(u=>u.id===current.id),october=notes.updates.find(u=>u.id==='perplexity-2026-10-19-computer');
 assert.equal(current.publishedAt,'2026-11-24');
 assert.equal(current.checkedAt,'2026-12-02');
 assert.equal(article.sourceUrl,'https://www.perplexity.ai/changelog/multiagent-teammates-on-mobile-and-chrome-extension');
 assert.equal(current.sourceUrl,article.sourceUrl);
 assert.match(current.audience,/웹의 모든 사용자.*Multiagent.*Max·Enterprise Max/);
 assert.match(current.rollout,/최대 16개.*역할별/);
 assert.match(article.conditionSource.url,/enterprise-roles-and-permissions$/);
 assert.equal(october.checkedAt,'2026-10-22');
 assert.equal(october.publishedAt,'2026-10-19');
 assert.equal(savedNewsTarget(tool.id,october.title),'perplexity#'+october.id);
 assert.equal(savedNewsTarget(tool.id,current.title),'perplexity#'+current.id);
});

test('the November 30 desktop, terminal and Figma articles preserve earlier publication links and verification dates',()=>{
 const {load}=harness();
 const {findTool,searchCatalog}=load('lib/catalog');
 const {officialNotes,savedNewsTarget}=load('lib/official-notes');
 for(const [id,publication,oldId,url] of [
  ['cursor','cursor-2026-11-30-grok-build-desktop','cursor-2026-10-16-cloud-canvases','https://grok.com/news/cursor-is-now-grok-build'],
  ['grok-build','grok-build-2026-11-30-tui-models','grok-build-memory-2026-09-16','https://grok.com/news/cursor-is-now-grok-build#grok-build-tui'],
  ['figma','figma-2026-11-30-workspace-templates-skills','figma-2026-10-15','https://www.figma.com/release-notes/?title=publish-templates-and-skills-to-a-workspace'],
 ]){
  const tool=findTool(id),notes=officialNotes(id),current=notes.updates.find(u=>u.id===publication),archived=notes.updates.find(u=>u.id===oldId);
  assert.equal(tool.latestUpdate.id,publication);
  assert.equal(current.sourceUrl,url);
  assert.equal(current.publishedAt,'2026-11-30');
  assert.equal(current.checkedAt,'2026-12-02');
  assert.equal(archived.checkedAt,'2026-10-22');
  assert.equal(savedNewsTarget(id,current.title),id+'#'+publication);
  assert.equal(savedNewsTarget(id,archived.title),id+'#'+oldId);
 }
 const memory=officialNotes('grok-build').updates.find(u=>u.id==='grok-build-memory-2026-09-16');
 assert.equal(memory.legacyAnchor,'grok-build-2026-09-16-memory');
 assert.equal(memory.sourceUrl,'https://x.ai/news/grok-build-memory');
 for(const [query,id] of [['Cursor','cursor'],['커서','cursor'],['Grok Build','grok-build'],['Grok Build Desktop','cursor'],['그록 빌드 데스크톱','cursor'],['Grok Build TUI','grok-build'],['그록 빌드 터미널','grok-build']]){
  assert.equal(searchCatalog(query)[0].id,id,query);
 }
 assert.deepEqual(Array.from(searchCatalog('그록 빌드').slice(0,2),x=>x.id),['grok-build','cursor']);
});

test('Claude’s dated Projects announcement and earlier connector article remain individually reachable',()=>{
 const {load}=harness();
 const tool=load('lib/catalog.ts').findTool('claude');
 const notes=read().find(entry=>entry.toolId===tool.id);
 const {profilePublications}=load('lib/profile-articles.ts');
 const articles=profilePublications(notes,tool.latestUpdate);
 const projects=notes.updates.find(update=>update.id==='claude-2026-11-30-projects-beta');
 const files=notes.updates.find(update=>update.id==='claude-2026-11-24-connector-files');
 assert.equal(projects.publishedAt,'2026-11-30');
 assert.equal(files.publishedAt,'2026-11-24');
 assert.equal(projects.sourceUrl,'https://claude.com/changelog/claude-projects-beta-team-enterprise');
 assert.match(files.sourceUrl,/18534325-send-files-to-connected-apps/);
 for(const update of [projects,files]){
  assert.ok(articles.some(article=>article.title===update.title&&article.sourceUrl===update.sourceUrl));
  assert.equal(new URL(update.conditionSource.url).hostname,'support.claude.com');
 }
});

test('independent announcements published the same day can be opened, searched and saved separately',async()=>{
 const {load}=harness();
 const {findTool}=load('lib/catalog');
 const {officialNotes,savedNewsTarget}=load('lib/official-notes');
 const {searchPublicContent}=load('lib/public-content-search');
 const {profilePublications}=load('lib/profile-articles');
 for(const [service,primary,companion,previous,olderSibling] of [
  ['chatgpt','chatgpt-2026-12-08-real-estate','chatgpt-2026-12-08-dot-email','chatgpt-2026-12-01-movie-showtimes','chatgpt-2026-12-01-digital-gift-cards'],
  ['claude','claude-2026-12-08-slack-tag','claude-2026-12-08-quickbooks','claude-2026-12-01-apple-watch','claude-2026-12-01-reflect-time'],
 ]){
  const tool=findTool(service),notes=officialNotes(service),current=tool.latestUpdate;
  assert.equal(current.id,primary);
  const articles=profilePublications(notes,current);
  for(const type of ['all','news']){
   const {results}=await searchPublicContent(tool.name,type);
   const stories=results.filter(result=>result.href.split('#')[0]==='/news/'+service);
   assert.deepEqual(Array.from(stories.slice(0,2),result=>result.href),[
    '/news/'+service,'/news/'+service+'#'+companion,
   ]);
   const dates=Array.from(stories,result=>result.meta.match(/\d{4}-\d{2}-\d{2}$/)?.[0]||'');
   assert.deepEqual(dates,[...dates].sort().reverse());
  }
  for(const id of [primary,companion,previous,olderSibling]){
   const issue=notes.updates.find(item=>item.id===id);
   const date=[primary,companion].includes(id)?'2026-12-08':'2026-12-01';
   assert.equal(issue.publishedAt,date);
   assert.ok(articles.some(article=>article.title===issue.title&&article.sourceUrl===issue.sourceUrl));
   assert.equal(savedNewsTarget(service,issue.title),service+'#'+id);
   const {results}=await searchPublicContent(issue.title,'news');
   const matches=results.filter(result=>result.title===issue.title);
   assert.equal(matches.length,1);
   assert.equal(matches[0].href,'/news/'+service+(id===primary?'':'#'+id));
   if(id===companion)assert.match(matches[0].meta,/같은 날 소식/);
   if(id===previous||id===olderSibling)assert.match(matches[0].meta,/지난 소식/);
  }
 }
});

test('Vercel Sandbox news and saved Pro build pricing retain separate dates, conditions and sources',async()=>{
 const {load}=harness();
 const {officialNotes,savedNewsTarget}=load('lib/official-notes.ts');
 const {profilePublications}=load('lib/profile-articles.ts');
 const {searchPublicContent}=load('lib/public-content-search.ts');
 const current=load('lib/catalog.ts').findTool('vercel').latestUpdate;
 const notes=officialNotes('vercel');
 const sandbox=notes.updates.find(issue=>issue.id==='vercel-2026-11-30-sandbox-session-webhooks');
 const pricing=notes.updates.find(issue=>issue.id==='vercel-2026-11-25-standard-build-billing');
 assert.equal(sandbox.publishedAt,'2026-11-30');
 assert.equal(sandbox.checkedAt,'2026-12-01');
 assert.equal(sandbox.sourceUrl,'https://vercel.com/changelog/vercel-sandbox-adds-session-lifecycle-webhooks');
 assert.match(sandbox.audience,/Pro·Enterprise/);
 assert.match(sandbox.rollout,/POST/);
 assert.equal(sandbox.conditionSource.url,'https://vercel.com/docs/sandbox/lifecycle-webhooks#subscribe-to-session-events');
 assert.equal(pricing.publishedAt,'2026-11-25');
 assert.equal(pricing.checkedAt,'2026-11-26');
 assert.equal(pricing.sourceUrl,'https://vercel.com/changelog/standard-builds-for-existing-pro-teams-have-moved-to-usage-based-billing');
 assert.match(pricing.summary,/\$0\.014.*월 사용 크레딧/);
 const articles=profilePublications(notes,current);
 for(const issue of [sandbox,pricing]){
  assert.ok(articles.some(article=>article.title===issue.title&&article.sourceUrl===issue.sourceUrl));
  assert.equal(savedNewsTarget('vercel',issue.title),'vercel#'+issue.id);
 }
 const search=await searchPublicContent('웹훅','news');
 assert.ok(search.results.some(result=>result.title===sandbox.title&&result.href==='/news/vercel#'+sandbox.id));
});
