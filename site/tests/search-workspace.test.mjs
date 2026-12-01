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
  const compiled={exports:{}};
  vm.runInNewContext(outputText,{module:compiled,exports:compiled.exports,URLSearchParams,require:id=>dependencies[id]??require(id)});
  return compiled.exports;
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
    './SearchRecommendations':{default:()=>null},'./Provider':{useApp:()=>({user:null})},'./ToolUI':{},
    '@/lib/search-comparison-return':harness().load('lib/search-comparison-return'),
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

test('a function recommendation leads with its outcome and links to the documented feature and product comparison',async()=>{
  const h=harness();
  const topics=[
    {id:'automation',name:'자동화 생성',icon:icons.Workflow,jobs:[]},
    {id:'research',name:'리서치',icon:icons.Globe,jobs:[]},
  ];
  const {default:Recommendations}=component('SearchRecommendations',{
    '@/lib/event-phase':h.load('lib/event-phase'),
    './Link':link,'./SearchWorkspace':search,
    '@/lib/content':h.load('lib/content'),'@/lib/search-topics':{homeFunctionTopics:topics,searchTopics:topics},
    '@/lib/topic-suggestions':h.load('lib/topic-suggestions'),
    '@/lib/saved-content-kinds':h.load('lib/saved-content-kinds'),
  });
  const {items}=await h.load('lib/search-recommendations').getSearchRecommendations();
  const item=items.find(row=>row.href==='/tools/zapier');
  const feature=item.serviceFeatures.automation;
  const page=n=>parse(renderToStaticMarkup(createElement(Recommendations,{type:'tool',selected:'automation',page:n,items,communityUnavailable:false})));
  const tree=page(1);
  const allNames=['Airtable','Asana','ClickUp','Gemini','monday.com','Perplexity','Slack','Trello'];
  const heading=tree.querySelector('#search-suggestions h2');
  assert.equal(heading.querySelector('span').text,'자동화 생성');
  assert.equal(heading.querySelector('small').text,'도구 '+(2+allNames.length)+'개');
  assert.equal(tree.querySelector('.search-function-switch').getAttribute('href'),'#search-functions');
  assert.equal(tree.querySelector('.search-function-switch').text.trim(),'2개 분야 보기');
  assert.equal(tree.querySelector('.search-function-explore').getAttribute('href'),'/explore');
  assert.ok(tree.querySelector('#search-functions button[aria-pressed=true]'));
  const row=tree.querySelector('#search-suggestions li');
  const [product,source]=row.querySelectorAll('a');
  assert.equal(product.text.trim(),item.title);
  assert.equal(product.getAttribute('href'),item.href);
  assert.equal(row.querySelector('.search-function-name').text,feature.outcome);
  assert.equal(row.querySelector('.search-function-description').text,feature.example.summary);
  assert.equal(source.getAttribute('href'),feature.example.sourceUrl);
  assert.equal(source.getAttribute('aria-label'),item.title+' '+feature.name+' 공식 예시');
  const primary=tree.querySelector('[aria-labelledby="function-primary"]');
  const comparison=tree.querySelector('.search-function-compare');
  assert.equal(comparison.getAttribute('href'),'/compare?ids=zapier,make');
  assert.equal(comparison.getAttribute('aria-label'),'Zapier · Make 비교');
  const additional=tree.querySelector('[aria-labelledby="function-additional"]');
  assert.deepEqual(primary.querySelectorAll('.search-function-product').map(el=>el.text.trim()),['Zapier','Make']);
  for(const entry of primary.querySelectorAll('li')){
    const {condition,example,sourceUrl}=items.find(item=>item.href===entry.querySelector('.search-function-product').getAttribute('href')).serviceFeatures.automation;
    assert.ok(condition);
    assert.equal(entry.querySelector('.search-function-disclosure p').childNodes[0].text.trim(),condition);
    assert.equal(entry.querySelector('.search-function-source').getAttribute('href'),example.sourceUrl);
    const conditionSource=entry.querySelector('.search-function-disclosure p a');
    if(example.sourceUrl!==sourceUrl)assert.equal(conditionSource.getAttribute('href'),sourceUrl);
    else assert.equal(conditionSource,null);
    assert.equal(entry.querySelector('.search-function-disclosure summary').text,'이용 조건');
    assert.equal(entry.querySelector('.search-function-disclosure').hasAttribute('open'),false);
  }
  assert.match(tree.querySelector('#function-primary').text,/주 분야가 자동화인 도구 2개/);
  assert.equal(tree.querySelector('#function-additional').text,'자동화도 지원하는 도구 '+allNames.length+'개 · 이름순');
  const terms=tree.querySelector('.search-function-terms');
  assert.equal(terms.querySelector('summary').text,'이용 조건 '+allNames.length+'개');
  assert.equal(terms.hasAttribute('open'),false);
  const next=page(2);
  for(const group of [terms,next.querySelector('.search-function-terms')]){
    const sources=group.querySelectorAll('dt a');
    assert.deepEqual(group.querySelectorAll('dt').map(el=>el.firstChild.text.trim()),allNames);
    assert.ok(sources.every(el=>el.text.trim()==='공식 근거'));
    const features=allNames.map(name=>items.find(i=>i.type==='tool'&&i.title===name).serviceFeatures.automation);
    assert.deepEqual(sources.map(el=>el.getAttribute('href')),features.map(f=>f.sourceUrl));
    assert.deepEqual(group.querySelectorAll('dd').map(el=>el.text),features.map(f=>f.condition));
  }
  const shortcuts=next.querySelector('.search-function-shortcuts');
  assert.equal(shortcuts.querySelector('[aria-current=page]').getAttribute('href'),'/search?type=tool&topic=automation&page=2#search-suggestions');
  assert.equal(shortcuts.querySelector('a:not([aria-current])').getAttribute('href'),'/search?type=tool&topic=research#search-suggestions');
  assert.equal(next.querySelector('#function-primary'),null);
  assert.equal(next.querySelector('.search-function-compare'),null);
  assert.equal(next.querySelector('#function-additional').text,tree.querySelector('#function-additional').text);
  const more=next.querySelector('[aria-labelledby="function-additional"]');
  const titles=list=>list.querySelectorAll('.search-function-product').map(link=>link.text.trim());
  assert.deepEqual(titles(additional),allNames.slice(0,4));
  assert.deepEqual(titles(more),allNames.slice(4));
  const recurring=more.querySelector('.search-function-product[href="/tools/perplexity"]').closest('li');
  assert.equal(recurring.querySelector('.search-function-name').text,'반복 작업을 일정에 맞춰 실행하기');
});

test('public search suggestions show community timestamps in Seoul and calendar dates from news sources',()=>{
  const h=harness();
  const {default:Recommendations}=component('SearchRecommendations',{
    '@/lib/event-phase':h.load('lib/event-phase'),
    './Link':link,'./SearchWorkspace':search,
    '@/lib/content':h.load('lib/content'),'@/lib/search-topics':{homeFunctionTopics:[],searchTopics:[]},
    '@/lib/topic-suggestions':h.load('lib/topic-suggestions'),
    '@/lib/saved-content-kinds':h.load('lib/saved-content-kinds'),
  });
  for(const [type,date,label] of [
    ['community','2026-12-31T15:00:00.000Z','2027.01.01'],
    ['news','2026-12-31','2026.12.31'],
  ]){
    const item={type,date,title:'공개 글',href:'/source',detail:'글 요약',topics:[]};
    const markup=renderToStaticMarkup(createElement(Recommendations,{type,selected:'',page:1,items:[item],communityUnavailable:false}));
    const time=parse(markup).querySelector('.search-published-date');
    assert.equal(time.getAttribute('datetime'),date);
    assert.equal(time.text.trim(),label);
  }
});

test('a selected community topic counts matching recommendations across pages',()=>{
  const h=harness();
  const writing={id:'writing',name:'문서 생성',icon:icons.FileText,jobs:[]};
  const {default:Recommendations}=component('SearchRecommendations',{
    '@/lib/event-phase':h.load('lib/event-phase'),
    './Link':link,'./SearchWorkspace':search,
    '@/lib/content':h.load('lib/content'),'@/lib/search-topics':{homeFunctionTopics:[],searchTopics:[writing]},
    '@/lib/topic-suggestions':h.load('lib/topic-suggestions'),
    '@/lib/saved-content-kinds':h.load('lib/saved-content-kinds'),
  });
  const items=Array.from({length:8},(_,i)=>({
    type:'community',title:'글 '+i,detail:'공개 글',href:'/community/'+i,topics:[i<7?'writing':'research'],
  }));
  const results=(selected,page)=>parse(renderToStaticMarkup(createElement(Recommendations,{type:'community',selected,page,items}))).querySelector('#search-suggestions');
  assert.equal(results('',1).querySelector('h2').text,'추천 커뮤니티 글');
  for(const [page,visibleCount] of [[1,6],[2,1]]){
    const panel=results('writing',page);
    assert.equal(panel.querySelector('h2').text,'문서 생성 추천 글 7개');
    assert.equal(panel.querySelectorAll('li[data-kind=community]').length,visibleCount);
    const pagination=panel.querySelector(page===1?'a[rel=next]':'a[rel=prev]');
    assert.equal(pagination.getAttribute('href'),'/search?type=community&topic=writing'+(page===1?'&page=2':'')+'#search-suggestions');
  }
});

test('a tool topic outside the four home functions keeps all matching tools reachable',()=>{
  const h=harness();
  const topics=[
    {id:'automation',name:'자동화 생성',icon:icons.Workflow,jobs:[]},
    {id:'coding',name:'코딩',icon:icons.Code,jobs:[]},
  ];
  const {default:Recommendations}=component('SearchRecommendations',{
    '@/lib/event-phase':h.load('lib/event-phase'),
    './Link':link,'./SearchWorkspace':search,
    '@/lib/content':h.load('lib/content'),'@/lib/search-topics':{homeFunctionTopics:topics.slice(0,1),searchTopics:topics},
    '@/lib/topic-suggestions':h.load('lib/topic-suggestions'),'@/lib/saved-content-kinds':h.load('lib/saved-content-kinds'),
  });
  const items=Array.from(h.load('lib/tool-suggestions').toolItems);
  const expected=Array.from(h.load('lib/topic-suggestions').suggestionsForTopic(items,'coding',false),item=>item.href);
  assert.ok(expected.length>6);
  const seen=[];
  const pages=Math.ceil(expected.length/6);
  for(let page=1;page<=pages;page++){
    const panel=parse(renderToStaticMarkup(createElement(Recommendations,{type:'tool',selected:'coding',page,items}))).querySelector('#search-suggestions');
    const url='/search?type=tool&topic=coding'+(page===1?'':'&page='+page)+'#search-suggestions';
    assert.equal(panel.querySelector('.search-function-shortcuts [aria-current=page]').getAttribute('href'),url);
    assert.equal(panel.querySelector('.search-function-shortcuts a:not([aria-current])').text,'자동화 생성');
    assert.equal(panel.querySelector('a[rel=next]')?.text,page<pages?'다음 페이지':undefined);
    assert.equal(panel.querySelector('a[rel=prev]')?.text,page>1?'이전 페이지':undefined);
    seen.push(...panel.querySelectorAll('li[data-kind=tool] a.search-suggestion-link').map(a=>a.getAttribute('href')));
  }
  assert.deepEqual(seen,expected);
});
