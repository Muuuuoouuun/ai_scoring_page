import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';

const app=harness();
const {findTool}=app.load('lib/catalog.ts');
const {comparisonFeatures}=app.load('lib/comparison-features.ts');

test('comparable product features retain separate official sources and verification dates',()=>{
 for(const ids of [['chatgpt','claude'],['claude','chatgpt']]){
  const rows=comparisonFeatures(ids.map(findTool));
  assert.deepEqual(Array.from(rows,row=>row.label).sort(),['문서 업로드','슬라이드 공유']);
  for(const row of rows){
   for(const id of ids)assert.equal(row.features.get(id)?.checkedAt,'2026-11-26');
   assert.notEqual(row.features.get(ids[0]).sourceUrl,row.features.get(ids[1]).sourceUrl);
  }
 }
});

test('a third tool keeps its own documented capability without inheriting the other two tools’ feature claims',()=>{
 const rows=comparisonFeatures(['chatgpt','claude','linear'].map(findTool));
 const slideRow=rows.find(row=>row.label==='슬라이드 공유');
 assert.equal(slideRow.features.has('linear'),false);
 assert.ok(rows.some(row=>row.features.has('linear')));
 const projects=comparisonFeatures(['linear','jira'].map(findTool)).find(row=>row.label==='업무·프로젝트 관리');
 assert.equal(projects.features.size,2);
});
