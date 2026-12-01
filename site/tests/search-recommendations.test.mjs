import assert from 'node:assert/strict';
import test from 'node:test';
import {harness} from './api-harness.mjs';

test('empty search offers linked tools across the eight work areas and orders events by phase',async()=>{
  const now='2026-11-26T01:00:00Z';
  const h=harness(undefined,{now:()=>now});
  const {getSearchRecommendations}=h.load('lib/search-recommendations');
  const {items}=await getSearchRecommendations();
  const tools=items.filter(item=>item.type==='tool');
  const topics=new Set(tools.flatMap(item=>item.topics));
  assert.deepEqual([...topics].sort(),['audio','automation','coding','image','meeting','research','video','writing']);
  const pairs=items.filter(item=>item.type==='comparison');
  const documents=pairs.find(item=>item.title==='ChatGPT vs Claude');
  assert.match(documents.detail,/PDF/);
  assert.equal(documents.href,'/compare?ids=chatgpt,claude&focus=documents');
  for(const [topic,ids] of [['image','midjourney,adobe-firefly'],['automation','zapier,make']]){
    const pair=pairs.find(item=>item.href==='/compare?ids='+ids);
    assert.equal(pair.primaryTopic,topic);
    assert.ok(pair.topics.includes(topic)&&pair.logo&&pair.secondLogo);
  }
  assert.equal(new Set(items.map(item=>item.href)).size,items.length);
  const events=items.filter(item=>item.type==='event');
  const source=h.load('lib/content').events;
  const active=source.filter(e=>Date.parse(e.endsAt)>Date.parse(now)).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt));
  assert.ok(active.length);
  assert.equal(events[0].href,'/news?tab=events#'+active[0].id);
  assert.equal(events[0].endDate,active[0].endDate);
  assert.ok(events.slice(active.length).every(e=>e.phase==='ended'));
});

test('home function choices use the name, description and official URL of the same catalog feature',async()=>{
  const h=harness();
  const {getSearchRecommendations}=h.load('lib/search-recommendations');
  const {findTool,categories}=h.load('lib/catalog');
  const {featureOutcome}=h.load('lib/profile-features');
  const {items}=await getSearchRecommendations();
  const examples={image:'adobe-firefly',writing:'claude',automation:'make',research:'perplexity'};
  for(const [topic,example] of Object.entries(examples)){
    const matches=items.filter(item=>item.serviceFeatures?.[topic]);
    assert.ok(matches.some(item=>item.href==='/tools/'+example));
    for(const item of matches){
      const tool=findTool(item.href.slice('/tools/'.length));
      assert.equal(item.toolId,tool.id);
      assert.notEqual(tool.kind,'model');
      assert.equal(item.serviceCategory,categories[tool.category]);
      const evidence=item.serviceFeatures[topic];
      const feature=tool.features.find(entry=>entry.name===evidence.name&&entry.sourceUrl===evidence.sourceUrl);
      assert.ok(feature);
      assert.equal(evidence.outcome,featureOutcome(tool,feature));
      assert.ok(evidence.name&&evidence.description&&evidence.sourceUrl);
      assert.ok(tool.features.some(feature=>feature.status!=='unknown'&&feature.name===evidence.name&&feature.sourceUrl===evidence.sourceUrl&&feature.description===evidence.description&&feature.condition===evidence.condition),item.title);
    }
  }
  const docs=items.find(item=>item.href==='/tools/clickup').serviceFeatures.writing;
  assert.equal(docs.sourceUrl,'https://clickup.com/features/docs');
  assert.match(docs.description,/실시간으로 편집/);
  const clickupSources=findTool('clickup').sourceUrls;
  assert.equal(clickupSources.filter(url=>url===docs.sourceUrl).length,1);
  assert.ok(clickupSources.includes('https://clickup.com/pricing'));
  assert.equal(items.find(item=>item.href==='/tools/figma').serviceFeatures.image,undefined);
  const gemini=items.find(item=>item.href==='/tools/gemini');
  assert.equal(gemini.serviceFeatures.research.sourceUrl,'https://support.google.com/gemini/answer/15719111?hl=ko');
  assert.match(gemini.serviceFeatures.research.name,/Deep Research/);
  const research=h.load('lib/topic-suggestions').suggestionsForTopic(items,'research',true);
  assert.deepEqual(Array.from(research.slice(0,2),item=>item.toolId),['perplexity','notebooklm']);
  const notebook=research[1].serviceFeatures.research;
  assert.equal(notebook.name,'소스 기반 대화');
  assert.match(notebook.description,/선택한 자료.*인용/);
  assert.equal(notebook.sourceUrl,'https://support.google.com/gemininotebook/answer/16179559?hl=ko');
});

test('recommendations include only published original posts and retain other kinds on a community outage',async()=>{
  const h=harness();
  const {getSearchRecommendations}=h.load('lib/search-recommendations');
  const insert=h.sql.prepare('INSERT INTO posts(id,user_id,author,kind,parent_id,title,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)');
  for(const [id,parent,status] of [['listed',null,'published'],['hidden',null,'hidden'],['reply','listed','published']]){
    insert.run(id,'private-user-key','사용자',parent?'reply':'discussion',parent,'코드 작성','사용 경험',status,'2026-12-31T14:59:59.999Z','2026-12-31T15:00:00.000Z');
  }
  const result=await getSearchRecommendations();
  const rows=result.items.filter(item=>item.type==='community');
  const listed=rows.find(item=>item.href==='/community/listed');
  assert.equal(listed.date,'2026-12-31T14:59:59.999Z');
  const {searchPublicContent}=h.load('lib/public-content-search');
  const typed=await searchPublicContent('코드 작성','community');
  assert.equal(typed.results.find(item=>item.href===listed.href).meta,'공개 경험 · 2027-01-01');
  assert.ok(rows.every(item=>!['/community/hidden','/community/reply'].includes(item.href)));
  assert.ok(!JSON.stringify(rows).includes('private-user-key'));
  assert.equal(result.communityUnavailable,false);
  h.sql.exec('DROP TABLE posts');
  const partial=await getSearchRecommendations();
  assert.equal(partial.communityUnavailable,true);
  assert.ok(partial.items.some(item=>item.type==='tool'));
});

test('typed search finds long Korean text and treats percent and underscore as literal characters',async()=>{
  const h=harness();
  const {searchPublicContent}=h.load('lib/public-content-search');
  const title='자동화 기능으로 여러 업무 앱의 자료를 정리하는 방법';
  const insert=h.sql.prepare('INSERT INTO posts(id,user_id,author,kind,title,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)');
  insert.run('long-public','alpha','Alpha','discussion',title,'API 50%_완료','published','2026-12-01','2026-12-01');
  insert.run('other-public','beta','Beta','discussion','다른 자료','API 5000완료','published','2026-12-01','2026-12-01');
  for(const query of [title,'api 50%_완료','%_']){
    const found=await searchPublicContent(query,'community');
    assert.equal(found.partial,false);
    assert.deepEqual(Array.from(found.results,row=>row.id),['long-public']);
  }
});

test('event search uses the same destination and phase as recommendations at both boundaries',async()=>{
  let clock;
  const h=harness(undefined,{now:()=>clock});
  const {events,eventDateRange,eventTimeZoneLabel}=h.load('lib/content');
  const {eventPhaseLabel}=h.load('lib/event-phase');
  const {GET}=h.load('app/api/search/route');
  const {getSearchRecommendations}=h.load('lib/search-recommendations');
  for(const [id,liveLabel] of [['aws-reinvent-2026','개최 기간'],['openai-devday-2026','진행 중']]){
    const event=events.find(item=>item.id===id);
    for(const [time,phase,label] of [
      [Date.parse(event.startsAt)-1,'upcoming','예정'],
      [Date.parse(event.startsAt),'live',liveLabel],
      [Date.parse(event.endsAt)-1,'live',liveLabel],
      [Date.parse(event.endsAt),'ended','종료'],
    ]){
      clock=new Date(time).toISOString();
      const url=new URL('https://example.invalid/api/search');
      url.search=new URLSearchParams({q:event.title,type:'event'});
      const result=(await (await GET(new Request(url))).json()).results.find(r=>r.id===event.id);
      const suggestion=(await getSearchRecommendations()).items.find(item=>item.href===result.href);
      assert.equal(suggestion.phase,phase);
      assert.equal(eventPhaseLabel(suggestion.phase,suggestion.schedulePrecision),label);
      assert.equal(suggestion.timeZoneLabel,eventTimeZoneLabel(event));
      assert.equal(result.meta,[label,eventDateRange(event),suggestion.timeZoneLabel].join(' · '));
      if(id==='aws-reinvent-2026')assert.match(result.meta,/2026\. 11\. 30 – 2026\. 12\. 04/);
    }
  }
});
