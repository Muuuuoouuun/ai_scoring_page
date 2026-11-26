import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';

const {filterWorkspaceLibrary}=harness().load('components/workspace-library-search.ts');
const tools=[
  {id:'a',payload:{name:'Studio AI',status:'using',collection:'work',purpose:'회의 준비',plan:'Team'}},
  {id:'b',payload:{name:'직접 등록 서비스',status:'trial',collection:'work',note:'발표 리허설'}},
  {id:'c',payload:{name:'내 읽기 도구',status:'using'}},
];
const groups=[
  {id:'work',payload:{name:'기획팀',description:'제안서 프로젝트'}},
  {id:'empty',payload:{name:'다음 분기',description:'후보 조사'}},
];
function ids(records){return Array.from(records,record=>record.id);}
function search(q,status='all',group=''){return filterWorkspaceLibrary(tools,groups,q,status,group);}

test('personal tool search matches only saved names, plans, purposes, notes and linked collections',()=>{
  assert.deepEqual(ids(search('ＳＴＵＤＩＯ  회의').visibleTools),['a']);
  assert.deepEqual(ids(search('기획팀 team').visibleTools),['a']);
  assert.deepEqual(ids(search('리허설').visibleTools),['b']);
  assert.deepEqual(ids(search('프로젝트').visibleTools),['a','b']);
  assert.deepEqual(ids(search('프로젝트').visibleCollections),['work']);
  assert.deepEqual(ids(search('후보').visibleTools),[]);
  assert.deepEqual(ids(search('후보').visibleCollections),['empty']);
  assert.deepEqual(ids(search('ChatGPT').visibleTools),[]);
  assert.deepEqual(ids(search('   ').visibleTools),['a','b','c']);
  assert.equal(search('  ').hasQuery,false);
});
test('search combines with status and collection selections while preserving collection management without a query',()=>{
  assert.deepEqual(ids(search('기획','trial','work').visibleTools),['b']);
  assert.deepEqual(ids(search('기획','all','empty').visibleTools),[]);
  assert.deepEqual(ids(search('기획','all','empty').visibleCollections),[]);
  assert.deepEqual(ids(search('','using','work').visibleTools),['a']);
  assert.deepEqual(ids(search('','using','work').visibleCollections),['work','empty']);
  assert.deepEqual(ids(filterWorkspaceLibrary([],groups,'','all','').visibleCollections),['work','empty']);
});
