import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';
const h=harness();
const {normalizeTopics,defaultTopics,toolsForTopic,topicHref,featureForTopic}=h.load('lib/discovery-preferences.ts');
const {catalog}=h.load('lib/catalog.ts');
test('untrusted stored preferences retain valid unique topics and recover from empty or malformed data',()=>{
  assert.equal(JSON.stringify(normalizeTopics(['image','image','unknown',null,'ai'])),JSON.stringify(['image','ai']));
  for(const value of [null,{},'ai',[],['unknown']])assert.equal(JSON.stringify(normalizeTopics(value)),JSON.stringify(defaultTopics));
  assert.equal(normalizeTopics(['ai','image','collaboration','development','productivity','research','writing']).length,6);
});
test('preferred topic links and home candidates use the same documented filters',()=>{
  assert.equal(topicHref('ai'),'/explore?kind=ai-app');
  assert.equal(topicHref('image'),'/explore?genre=image');
  assert.ok(toolsForTopic(catalog,'ai').length>0);
  assert.ok(toolsForTopic(catalog,'ai').every(t=>t.kind==='ai-app'));
  assert.ok(toolsForTopic(catalog,'image').some(t=>t.id==='figma'));
  assert.ok(toolsForTopic(catalog,'collaboration').some(t=>t.id==='slack'));
});
test('the same product points to the evidence for the selected topic',()=>{
  const chatgpt=catalog.find(tool=>tool.id==='chatgpt');
  const firefly=catalog.find(tool=>tool.id==='adobe-firefly');
  for (const [tool,topic,name] of [
    [chatgpt,'research','Deep Research'],[chatgpt,'writing','문서 초안·편집'],[chatgpt,'productivity','파일·데이터 분석'],
    [firefly,'image','이미지 생성·채우기'],[firefly,'video','영상 생성'],[firefly,'audio','음성·음악 생성'],
  ]) {
    const feature=featureForTopic(tool,topic);
    assert.equal(feature?.name,name);
    assert.ok(tool.features.includes(feature) && feature.sourceUrl && feature.description);
  }
});
test('a primary genre alone never produces an unsourced or unverified feature',()=>{
  const notebook=catalog.find(tool=>tool.id==='notebooklm');
  const valid=featureForTopic(notebook,'research');
  assert.equal(valid.name,'소스 기반 대화');
  for (const features of [[],[{...valid,sourceUrl:''}],[{...valid,status:'unknown'}]]) {
    for (const topic of ['research','ai']) assert.equal(featureForTopic({...notebook,features},topic),undefined);
  }
});
