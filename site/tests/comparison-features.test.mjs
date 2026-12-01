import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';

const app=harness();
const {findTool}=app.load('lib/catalog.ts');
const {comparisonFeatures}=app.load('lib/comparison-features.ts');
const {workComparisons}=app.load('lib/work-comparisons.ts');

test('each recommended pair answers one shared question with a named source for each tool',()=>{
 for(const pair of workComparisons){
  for(const order of [pair.tools,[...pair.tools].reverse()]){
   const axis=comparisonFeatures(order).find(row=>row.label===pair.decisionAxis);
   assert.ok(axis,pair.question);
   const urls=new Set();
   for(const tool of order){
    const fact=axis.features.get(tool.id);
    assert.ok(fact?.sourceLabel,pair.question+' '+tool.name);
    assert.ok(pair.decisions.some(pick=>pick.toolId===tool.id&&pick.label));
    urls.add(fact.sourceUrl);
   }
   assert.equal(urls.size,2,pair.question);
  }
 }
});

test('the PDF comparison preview leads to the same two tools and their sourced document conditions',()=>{
 const pair=workComparisons.find(item=>item.focus?.key==='documents');
 const target=new URL(pair.taskHref,'https://example.com');
 assert.equal(target.pathname,'/compare');
 assert.equal(target.searchParams.get('ids'),pair.tools.map(tool=>tool.id).join(','));
 assert.equal(target.searchParams.get('focus'),pair.focus.key);
 assert.equal(target.hash,'');
 const row=comparisonFeatures(pair.tools).find(item=>item.label===pair.focus.axis);
 for(const tool of pair.tools){
  const fact=row.features.get(tool.id);
  assert.ok(fact.shortDescription && fact.description && fact.sourceUrl,tool.name);
 }
 for(const item of workComparisons.filter(item=>!item.focus))assert.equal(item.taskHref,item.href);
});

test('comparable product features retain separate official sources and verification dates',()=>{
 for(const ids of [['chatgpt','claude'],['claude','chatgpt']]){
  const rows=comparisonFeatures(ids.map(findTool));
  assert.deepEqual(Array.from(rows,row=>row.label),['문서 업로드','슬라이드 공유']);
  assert.deepEqual(Array.from(rows[0].features.get('chatgpt').fileLimits,limit=>[limit.label,limit.value]),[['문서 용량','512MB'],['텍스트','200만 토큰']]);
  assert.match(rows[0].features.get('claude').condition,/101~1,000쪽은 텍스트만/);
  assert.deepEqual(Array.from(rows[0].features.get('claude').fileLimits,limit=>[limit.label,limit.value]),[['채팅','500MB'],['프로젝트','30MB']]);
  for(const row of rows){
   for(const id of ids){
    const verified=findTool(id).features.find(feature=>feature.comparisonAxis===row.label);
    assert.ok(verified?.checkedAt);
    assert.equal(row.features.get(id)?.checkedAt,verified.checkedAt);
   }
   assert.notEqual(row.features.get(ids[0]).sourceUrl,row.features.get(ids[1]).sourceUrl);
  }
 }
});

test('research and coding comparisons lead with the same sourced question in either selection order',()=>{
 const pairs=[
  {ids:['perplexity','gemini'],labels:['답변 출처','심층 조사'],facts:[/원문 인용/,/링크 표시/],hosts:['www.perplexity.ai','support.google.com']},
  {ids:['cursor','github-copilot'],labels:['변경 사항 검토','클라우드 작업 환경'],facts:[/영상·스크린샷/,/PR의 코드 변경/],hosts:['cursor.com','docs.github.com']},
 ];
 for(const {ids,labels,facts,hosts} of pairs){
  for(const order of [ids,[...ids].reverse()]){
   const rows=comparisonFeatures(order.map(findTool));
   assert.deepEqual(Array.from(rows,row=>row.label),labels);
   ids.forEach((id,index)=>{
    assert.match(rows[0].features.get(id).description,facts[index]);
    for(const row of rows){
     const evidence=row.features.get(id);
     assert.equal(new URL(evidence.sourceUrl).hostname,hosts[index]);
     assert.equal(evidence.checkedAt,'2026-11-26');
    }
   });
  }
 }
});

test('unrelated tools retain own evidence and an undocumented tool never inherits a peer’s claims',()=>{
 const transcription=findTool('grok-voice-transcribe-2');
 const model=findTool('gpt-6-1-sol');
 const missing={...model,id:'undocumented',features:[]};
 const rows=comparisonFeatures([transcription,model,missing]);
 assert.ok(rows.some(row=>row.label==='음성 전사'&&row.features.has(transcription.id)));
 assert.ok(rows.some(row=>row.features.has(model.id)));
 assert.ok(rows.every(row=>!row.features.has(missing.id)));
 assert.equal(comparisonFeatures([missing]).length,0);
 assert.equal(comparisonFeatures([findTool('gemini')])[0].label,'답변 출처');
});

test('a third tool keeps its own documented capability without inheriting the other two tools’ feature claims',()=>{
 const rows=comparisonFeatures(['chatgpt','claude','linear'].map(findTool));
 const slideRow=rows.find(row=>row.label==='슬라이드 공유');
 assert.equal(slideRow.features.has('linear'),false);
 assert.ok(rows.some(row=>row.features.has('linear')));
 const projects=comparisonFeatures(['linear','jira'].map(findTool)).find(row=>row.label==='업무·프로젝트 관리');
 assert.equal(projects.features.size,2);
});

test('automation comparisons distinguish Classic Zap Paths from task and credit billing',()=>{
 for(const ids of [['make','zapier'],['zapier','make']]){
  const rows=comparisonFeatures(ids.map(findTool));
  const paths=rows.find(row=>row.label==='조건별 경로 분기').features.get('zapier');
  assert.match(paths.description,/Classic Zap의 Paths/);
  assert.match(paths.condition,/Professional·Team·Enterprise/);
  assert.equal(paths.sourceUrl,'https://help.zapier.com/hc/en-us/articles/8496288555917-Add-branching-logic-to-Classic-Zaps-with-Paths');
  const usage=rows.find(row=>row.label==='자동화 사용량');
  assert.ok(usage);
  assert.equal(usage.features.get('make').sourceLabel,'크레딧 기준 요금');
  assert.equal(usage.features.get('make').sourceUrl,'https://www.make.com/pricing');
  assert.equal(usage.features.get('zapier').sourceLabel,'태스크 기준 요금');
  assert.equal(usage.features.get('zapier').sourceUrl,'https://zapier.com/pricing');
 }
});
