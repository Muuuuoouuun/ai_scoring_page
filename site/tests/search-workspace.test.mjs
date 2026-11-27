import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import {harness} from './api-harness.mjs';

const require=createRequire(import.meta.url);
const ts=require('typescript');
const {createElement}=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const {parse}=require('next/dist/compiled/node-html-parser');
const icons=require('lucide-react');

function component(name,dependencies={}){
  const source=readFileSync(new URL('../components/'+name+'.tsx',import.meta.url),'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});
  const module={exports:{}};
  vm.runInNewContext(outputText,{module,exports:module.exports,require:id=>dependencies[id]??require(id)});
  return module.exports;
}
const link=component('Link');
const navigation=component('WorkspaceNavigation',{'./Icons':icons,'./Link':link});
const search=component('SearchWorkspace',{'./Icons':icons,'./Link':link,'./WorkspaceNavigation':navigation});
const render=props=>parse(renderToStaticMarkup(createElement(search.default,props)));
const entries=root=>root.querySelectorAll('li a').map(a=>[a.getAttribute('aria-label'),a.getAttribute('href')]);
const destinations=Array.from(navigation.workspaceSections,s=>[s.label,navigation.workspaceHref(s.id)]);

test('empty global search offers every actual private menu through a native disclosure',()=>{
  const root=render({});
  assert.equal(root.querySelector('h2 a').getAttribute('href'),'/my');
  const directory=root.querySelector('details');
  assert.equal(directory.hasAttribute('open'),false);
  assert.match(directory.querySelector('summary').text,/개인 메뉴 8개/);
  assert.deepEqual(entries(directory),destinations);
});

test('account searches return published menu names and canonical destinations',()=>{
  for(const q of ['마이 페이지','Ｍｙ Ｐａｇｅ','마이페이지 메뉴','개인 메뉴']){
    const root=render({sections:search.matchingWorkspaceSections(q)});
    assert.equal(root.querySelector('details'),null);
    assert.deepEqual(entries(root),destinations,q);
  }
  for(const [q,id] of [
    ['내 서비스','library'],['업무별 모음','library'],['저장한 도구','library'],['저장한 비교표','saved'],['내가 작성한 댓글','activity'],
    ['마이페이지 구독 관리','subscription'],['구독료 절약','savings'],['구독 해지','cancellation'],
    ['내 알림','notifications'],['관심 알림','notifications'],['절약 제안','savings'],['내 계정 알림 설정','settings'],
  ]){
    const selected=search.matchingWorkspaceSections(q);
    assert.deepEqual(Array.from(selected,s=>s.id),[id],q);
    assert.deepEqual(entries(render({sections:selected})),[[navigation.workspaceSection(id).label,navigation.workspaceHref(id)]]);
  }
  for(const q of ['보고서 작성','저장한 비교표에 대한 후기','내 구독 비공개 메모']){
    assert.equal(search.matchingWorkspaceSections(q).length,0,q);
  }
});

test('type-specific recommendations retain a single immediately accessible related menu',()=>{
  for(const id of ['saved','library','activity']){
    const root=render({suggestedTab:id});
    assert.equal(root.querySelector('details'),null);
    assert.deepEqual(entries(root),[[navigation.workspaceSection(id).label,navigation.workspaceHref(id)]]);
  }
});

test('search has native filter forms and distinct open and close names that retain the current type',()=>{
  const {default:GlobalSearch}=component('GlobalSearch',{
    '@/lib/global-search':harness().load('lib/global-search'),
    './Icons':icons,'./Link':link,'./SearchWorkspace':search,
    './SearchRecommendations':{default:()=>null},'./Provider':{},'./ToolUI':{},
  });
  const root=parse(renderToStaticMarkup(createElement(GlobalSearch,{
    initialType:'event',recommendations:{items:[],communityUnavailable:false},
  })));
  const opener=root.querySelector('.search-type-picker');
  const name=opener.querySelector('.sr-only');
  assert.match(name.text,/현재 행사/);
  assert.equal(name.querySelector('.search-picker-open-name').text,'유형 더보기,');
  assert.equal(name.querySelector('.search-picker-close-name').text,'유형 접기,');
  assert.equal(root.querySelector('#'+opener.getAttribute('popovertarget')).getAttribute('popover'),'auto');
  const fallback=root.querySelector('.search-type-options');
  assert.equal(fallback.getAttribute('method'),'get');
  assert.equal(fallback.querySelector('button[value="event"]').getAttribute('aria-pressed'),'true');
});
