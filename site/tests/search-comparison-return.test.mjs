import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

const require=createRequire(import.meta.url);
const ts=require('typescript');
const source=readFileSync(new URL('../lib/search-comparison-return.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;

function fixture(){
  const body={};
  const document={body,activeElement:body};
  class Anchor{
    href='https://ais.example/compare?ids=chatgpt,claude&focus=documents';
    target='';
    closest(){return this;}
    matches(){return false;}
    focus(options){assert.equal(options.preventScroll,true);document.activeElement=this;}
  }
  const link=new Anchor();
  const history={state:{router:true},replaceState(value){this.state=value;}};
  const entry={key:'search-entry',index:2};
  const navigation={currentEntry:entry,activation:{entry,from:null,navigationType:'push'}};
  const listeners=new Map();
  const root={querySelector:()=>null,querySelectorAll:()=>[link],addEventListener:(event,fn)=>listeners.set(event,fn),removeEventListener:event=>listeners.delete(event)};
  const exports={};
  const window=Object.assign(new EventTarget(), {history,navigation,location:{hash:''},innerHeight:844});
  const getComputedStyle=element=>element.style;
  vm.runInNewContext(code,{exports,document,window,Element:Anchor,AbortController,getComputedStyle,URL});
  const mount=owner=>exports.enableSearchResultReturn(root,owner);
  const mountFeed=owner=>exports.enableCommunityFeedReturn(root,owner);
  const click=overrides=>listeners.get('click')({target:link,button:0,...overrides});
  const back=()=>{navigation.activation={entry:{...entry,index:-1},from:{index:3,url:link.href},navigationType:'traverse'};};
  const mountActivity=(owner,restore)=>exports.enableWorkspaceActivityReturn(root,owner,restore);
  const activityReturn=owner=>exports.workspaceActivityReturn(owner);
  const mountProducts=()=>exports.enableComparisonProductReturn(root);
  const mountModels=()=>exports.enableModelTableReturn(root);
  return {window,body,document,link,entry,history,navigation,mount,mountFeed,mountReview:(restore=true,owner=null,filters={tool:'claude',task:'',plan:''})=>exports.enableProfileReviewReturn(root,restore,owner,filters),reviewFilters:exports.profileReviewReturnFilters,mountActivity,activityReturn,mountProducts,mountModels,root,click,back};
}

test('returning from related discussions or a thread restores its feed link after native heading focus',()=>{
  for(const [selector,href] of [
    ['a[data-discussion-alternate]','/community?tool=claude&kind=discussion#community-feed-title'],
    ['a.community-post-link','/community/topic'],
    ['a.community-replies-link','/community/topic#replies'],
    ['a.community-read-link','/community/topic'],
  ]){
    const f=fixture();
    f.link.href='https://ais.example'+href;
    f.link.closest=s=>s.includes(selector)?f.link:null;
    const title={id:'community-feed-title',matches:s=>s===':target',contains:()=>false};
    f.root.contains=el=>el===title;
    const cleanup=f.mountFeed(null);f.click();cleanup();f.back();
    f.document.activeElement=title;
    f.mountFeed(null);
    assert.equal(f.document.activeElement,f.link);
  }
});

test('product reviews return to the exact title, original or related feed link after an in-place filter change',()=>{
  const origin='https://ais.example';
  for(const [position,href,from,shouldRestore] of [
    ['related','/community?tool=claude','/community?tool=gemini&kind=discussion#community-feed-title',true],
    ['related','/community?tool=claude','/community/thread',false],
    ['related','/community?tool=claude','https://publisher.example/community?tool=claude',false],
    ['title','/community/thread','/community/thread',true],
    ['original','/community/thread','/community/thread',true],
    ['original','/community/thread','/community/other-thread',false],
  ]){
    const f=fixture();f.document.querySelector=()=>null;
    const hrefAbsolute=new URL(href,origin).href;
    const anchors=['title','original','related'].map(value=>Object.assign(Object.create(f.link),{
      href:hrefAbsolute,dataset:{profileReviewLink:value},getBoundingClientRect:()=>({top:-90,bottom:-20}),
      closest(selector){return selector.includes('[data-profile-review-link]')?this:null;},
    }));
    f.root.querySelectorAll=()=>anchors;
    const source=anchors.find(link=>link.dataset.profileReviewLink===position);
    f.mountReview(false);f.click({target:source});
    f.navigation.activation={from:{index:3,url:new URL(from,origin).href},navigationType:'traverse'};
    f.mountReview(false);assert.equal(f.document.activeElement,f.body);
    f.mountReview();assert.equal(f.document.activeElement,shouldRestore?source:f.body);
  }
});

test('personal review conditions belong to the outbound link entry and the same service and owner',()=>{
  const f=fixture();f.link.href='https://ais.example/community?tool=claude';
  f.document.querySelector=()=>null;f.link.getBoundingClientRect=()=>({top:-88,bottom:-2});
  f.link.dataset={profileReviewLink:'related'};
  const conditions={tool:'claude',task:'문서 작성',plan:'Pro'};
  f.mountReview(false,'a',conditions);f.click({metaKey:true});
  assert.deepEqual(f.history.state,{router:true});
  f.click();assert.equal(f.reviewFilters('claude','a'),undefined);
  f.back();assert.deepEqual(f.reviewFilters('claude','a'),conditions);
  assert.equal(f.reviewFilters('claude','b'),undefined);assert.equal(f.reviewFilters('gpt','a'),undefined);
  f.navigation.activation.from.url='https://ais.example/tools/another';
  assert.equal(f.reviewFilters('claude','a'),undefined);
});

test('only a normal activation records the public comparison link and preserves router history',()=>{
  const f=fixture();const dispose=f.mount(null);
  for(const event of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1},{defaultPrevented:true}])f.click(event);
  f.link.target='_blank';f.click();
  assert.deepEqual(f.history.state,{router:true});
  f.link.target='';f.click();
  assert.deepEqual({...f.history.state.aisSearchComparisonReturn},{index:f.entry.index,entryKey:f.entry.key,href:f.link.href,owner:null});
  assert.equal(f.history.state.router,true);
  dispose();f.back();
  // WebKit may rebase the filtered search's index when it rebuilds the document on Back.
  f.navigation.currentEntry={index:0};
  f.mount(null);
  assert.equal(f.document.activeElement,f.link);
});

test('existing return markers without an entry key still restore on direct Back',()=>{
  const f=fixture();
  f.history.state.aisSearchComparisonReturn={index:f.entry.index,href:f.link.href,owner:null};
  f.back();f.mount(null);
  assert.equal(f.document.activeElement,f.link);
});

test('a full browser history restores the adjacent result after older entries are evicted',()=>{
  const f=fixture();
  f.entry.index=49;
  f.mount('reader');f.click();f.back();
  const restored={index:48,key:f.entry.key};
  f.navigation.currentEntry=restored;
  for(const [index,key,owner,shouldRestore] of [
    [50,restored.key,'reader',false], // Two entries forward can carry the same URL.
    [49,'another-entry','reader',false],
    [49,restored.key,'different-reader',false],
    [49,restored.key,'reader',true],
  ]){
    f.document.activeElement=f.body;
    f.navigation.currentEntry={...restored,key};
    f.navigation.activation={navigationType:'traverse',from:{index,url:f.link.href}};
    f.mount(owner);
    assert.equal(f.document.activeElement,shouldRestore?f.link:f.body);
  }
});

test('direct navigation, Forward, different entries, accounts and pre-existing focus retain native behavior',()=>{
  const f=fixture();f.mount('server-scope-a');f.click();
  for(const [kind,from,index,url,owner] of [
    ['push',3,2,f.link.href,'server-scope-a'],
    ['reload',3,2,f.link.href,'server-scope-a'],
    ['traverse',1,2,f.link.href,'server-scope-a'],
    ['traverse',5,4,f.link.href,'server-scope-a'],
    ['traverse',3,2,'https://ais.example/compare?ids=notion,slack','server-scope-a'],
    ['traverse',3,2,f.link.href,'server-scope-b'],
  ]){
    f.navigation.currentEntry={index};
    f.navigation.activation={entry:f.navigation.currentEntry,from:{index:from,url},navigationType:kind};
    f.mount(owner);
    assert.equal(f.document.activeElement,f.body);
  }
  f.back();const active={};f.document.activeElement=active;f.mount('server-scope-a');
  assert.equal(f.document.activeElement,active);
});

test('Back from a comparison restores the chosen link within the natively focused results fragment',()=>{
  const f=fixture();f.mount(null);f.click();f.back();
  const fragment={id:'search-suggestions',matches:s=>s===':target',contains:node=>node===f.link};
  f.document.activeElement=fragment;f.mount(null);
  assert.equal(f.document.activeElement,f.link);
  const other={...fragment,contains:()=>false};
  f.document.activeElement=other;f.mount(null);
  assert.equal(f.document.activeElement,other);
});

test('Back restores the originating previous or next link among duplicate search destinations',()=>{
  for(const [rel,page] of [['prev',1],['next',3]]){
    const f=fixture();
    const pager=f.link;
    pager.href='https://ais.example/search?type=tool&topic=coding'+(page===1?'':'&page='+page)+'#search-suggestions';
    pager.rel=rel;
    const isTracked=selector=>selector.includes('a[data-search-page]');
    pager.closest=selector=>isTracked(selector)?pager:null;
    const topic=Object.create(pager);
    topic.closest=()=>null;
    f.root.querySelectorAll=selector=>isTracked(selector)?[pager]:[topic];
    const dispose=f.mount(null);
    f.click({target:topic});
    assert.deepEqual(f.history.state,{router:true});
    f.click();dispose();
    f.back();
    f.document.activeElement={id:'search-suggestions',matches:s=>s===':target',contains:node=>node===pager};
    f.mount(null);
    assert.equal(f.document.activeElement,pager);
  }
});

test('a function recommendation returns to the chosen product, leaving its publisher and ordinary links alone',()=>{
  const f=fixture();
  f.link.href='https://ais.example/tools/zapier';
  const isProduct=selector=>selector.includes('a.search-function-product[href^="/tools/"]');
  f.link.closest=selector=>isProduct(selector)?f.link:null;
  const otherProduct=Object.assign(Object.create(f.link),{href:'https://ais.example/tools/make'});
  const ordinary=Object.assign(Object.create(f.link),{closest:()=>null});
  const publisher=Object.assign(Object.create(ordinary),{href:'https://zapier.com/blog/get-started-with-zapier/'});
  f.root.querySelectorAll=selector=>isProduct(selector)?[otherProduct,f.link]:[];
  const dispose=f.mount(null);
  for(const target of [ordinary,publisher])f.click({target});
  f.click({metaKey:true});
  assert.deepEqual(f.history.state,{router:true});
  f.click();dispose();f.back();f.mount(null);
  assert.equal(f.document.activeElement,f.link);
});

test('Back can restore a pager after landing on the older function chooser bookmark',()=>{
  const f=fixture();
  f.link.href='https://ais.example/search?type=tool&topic=coding#search-suggestions';
  const chooser={id:'search-functions',matches:s=>s===':target',contains:node=>node===chooser};
  f.root.querySelector=selector=>selector==='#search-functions'?chooser:null;
  const dispose=f.mount(null);f.click();dispose();f.back();
  f.document.activeElement=chooser;f.mount(null);
  assert.equal(f.document.activeElement,f.link);
});

test('returning from a product opens keyboard navigation at the activated card or table heading',()=>{
  const f=fixture();
  f.link.href='https://ais.example/tools/claude';
  f.link.dataset={comparisonDetail:'card'};
  const table=Object.assign(Object.create(Object.getPrototypeOf(f.link)),f.link,{dataset:{comparisonDetail:'table'}});
  f.root.querySelectorAll=()=>[f.link,table];
  for(const origin of [table,f.link]){
    f.document.activeElement=f.body;
    const dispose=f.mountProducts();
    f.click({target:origin});
    dispose();f.back();f.document.activeElement=f.body;
    f.mountProducts();
    assert.equal(f.document.activeElement,origin);
    assert.equal(f.history.state.aisSearchComparisonReturn,undefined);
  }
});

test('Back from an app restores the model row that linked to it when multiple rows use the same app',()=>{
  const f=fixture();
  f.link.href='https://ais.example/tools/claude';
  const second=Object.create(f.link);
  f.link.closest=selector=>selector==='tr'?{id:'model-first'}:f.link;
  second.closest=selector=>selector==='tr'?{id:'model-second'}:second;
  f.root.querySelectorAll=()=>[f.link,second];
  const dispose=f.mountModels();
  f.click({target:second});dispose();f.back();
  const earlierRow={id:'model-first',matches:s=>s===':target',contains:()=>false};
  f.root.contains=element=>element===earlierRow;
  f.document.activeElement=earlierRow;
  f.mountModels();
  assert.equal(f.document.activeElement,second);
});

test('a cold cross-origin Back restores only the activated publisher row once',()=>{
  const f=fixture();
  const selector='a.rank-model-name';
  f.link.href='https://www.aib.vote/models/claude-opus-5.5';
  f.link.matches=value=>value===selector;
  f.link.closest=value=>value==='tr'?{id:'model-claude-opus-5.5'}:value.includes(selector)?f.link:null;
  f.document.querySelector=()=>null;
  f.link.getBoundingClientRect=()=>({top:-50,bottom:0});
  let timing='back_forward';
  f.window.performance={getEntriesByType:()=>[{type:timing}]};
  const returnWithoutOrigin=kind=>{f.navigation.activation={entry:f.entry,from:null,navigationType:kind};};
  const record=()=>{
    f.document.activeElement=f.body;
    returnWithoutOrigin('push');
    const dispose=f.mountModels();f.click();dispose();
    assert.equal(f.history.state.aisModelTableReturn.publisher,true);
  };
  for(const [kind,type,restores] of [['traverse','back_forward',true],['replace','navigate',false],['reload','reload',false],['traverse','navigate',false]]){
    record();
    timing=type;returnWithoutOrigin(kind);
    const dispose=f.mountModels();
    assert.equal(f.document.activeElement,restores?f.link:f.body);
    assert.deepEqual({...f.history.state},{router:true});
    dispose();
    f.document.activeElement=f.body;
    returnWithoutOrigin('traverse');timing='back_forward';
    f.mountModels()();assert.equal(f.document.activeElement,f.body);
  }
  const dispose=f.mountModels();
  for(const modifier of ['ctrlKey','metaKey','shiftKey','altKey'])f.click({[modifier]:true});
  f.link.target='_blank';f.click();f.link.target='';
  assert.equal(f.history.state.aisModelTableReturn,undefined);
  f.click();
  f.window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}));
  assert.deepEqual({...f.history.state},{router:true});
  assert.equal(f.document.activeElement,f.body);
  dispose();
});

test('a publisher return corrects a top reset unless the reader has already moved',()=>{
  for(const action of ['top reset','native position','other position','wheel']){
    const f=fixture();let top=330;
    const moves=[],frames=[];
    f.link.href='https://www.aib.vote/models/claude-opus-5.5';
    f.link.matches=s=>s==='a.rank-model-name';
    f.link.closest=s=>s==='tr'?{id:'model-claude-opus-5.5'}:f.link;
    f.link.getBoundingClientRect=()=>({top,bottom:top+44});
    f.document.querySelector=()=>null;
    f.document.readyState='complete';
    f.window.performance={getEntriesByType:()=>[{type:'back_forward'}]};
    f.window.requestAnimationFrame=fn=>frames.push(fn);
    f.window.scrollBy=({top})=>moves.push(top);
    const dispose=f.mountModels();f.click();dispose();
    f.navigation.activation={navigationType:'traverse',from:null};
    f.window.scrollY=action==='other position'?150:0;
    top=action==='native position'?330:810;
    const stop=f.mountModels();
    if(action==='wheel')f.window.dispatchEvent(new Event('wheel'));
    while(frames.length)frames.shift()();
    assert.deepEqual(moves,action==='top reset'?[480]:[],action);
    stop();
  }
});

function checkViewportReturn(scope){
  const scenarios=['fragment scroll','already visible','wheel','pointerdown','touchstart','keydown','hash changed','different scroll','other focus','reload','unmount'];
  if(scope==='model table')scenarios.push('table heading','unrelated fragment');
  for(const scenario of scenarios){
    const f=fixture();
    let top=78, targetTop=78;
    const frames=[], moves=[];
    f.link.href='https://ais.example/tools/claude';
    if(scope==='product')f.link.dataset={comparisonDetail:'card'};
    else f.link.closest=selector=>selector==='tr'?{id:'model-fifth'}:f.link;
    f.link.getBoundingClientRect=()=>({top,bottom:top+134});
    let id=scope==='product'?'documents':'model-first';
    if(scenario==='table heading')id='rank-table';
    if(scenario==='unrelated fragment')id='news';
    const target={id,style:{scrollMarginTop:'0px'},getBoundingClientRect:()=>({top:targetTop})};
    f.root.contains=element=>element===target&&target.id==='model-first';
    f.document.querySelector=selector=>selector===':target'?target:null;
    f.document.documentElement={style:{scrollPaddingTop:'78px'}};
    f.document.readyState='interactive';
    f.window.location.hash='#'+id;
    f.window.requestAnimationFrame=fn=>frames.push(fn);
    f.window.scrollBy=options=>moves.push(options.top);
    const mount=scope==='product'?f.mountProducts:f.mountModels;
    const dispose=mount();f.click();dispose();
    top=scenario==='already visible'?78:-170;
    f.back();
    if(scenario==='reload')f.navigation.activation.navigationType='reload';
    const unmount=mount();
    if(['wheel','pointerdown','touchstart','keydown'].includes(scenario))f.window.dispatchEvent(new Event(scenario));
    if(scenario==='hash changed')target.id='other';
    if(scenario==='different scroll')targetTop=200;
    if(scenario==='other focus')f.document.activeElement=f.body;
    if(scenario==='unmount')unmount();
    f.window.dispatchEvent(new Event('pageshow'));
    while(frames.length)frames.shift()();
    assert.deepEqual(moves,scenario==='fragment scroll'||scenario==='table heading'?[-248]:[],scenario);
    unmount();
  }
}

test('a product return only corrects a native fragment scroll that hides the previously visible link',()=>checkViewportReturn('product'));
test('a model table return only corrects a scroll to the matched ranking fragment',()=>checkViewportReturn('model table'));

test('an activity entry restores only its own source link and identifies how far to reload the list',()=>{
  const f=fixture();
  f.link.href='https://ais.example/community/topic?reply=comment#reply-comment';
  f.link.dataset={activityDate:'2026-12-01T12:00:00Z'};
  f.document.querySelector=()=>null;
  f.link.getBoundingClientRect=()=>({top:-50,bottom:-10});
  f.link.closest=selector=>selector.includes('a[data-activity-date]')?f.link:null;
  const dispose=f.mountActivity('scope-a');
  f.click({metaKey:true});assert.equal(f.activityReturn('scope-a'),undefined);
  f.click();dispose();
  assert.equal(f.activityReturn('scope-a'),undefined);
  f.back();
  assert.equal(f.activityReturn('scope-b'),undefined);
  assert.equal(f.activityReturn('scope-a').href,f.link.href);
  assert.equal(f.activityReturn('scope-a').date,f.link.dataset.activityDate);
  f.mountActivity('scope-a');assert.equal(f.document.activeElement,f.link);
  const input={};f.document.activeElement=input;
  f.mountActivity('scope-a');assert.equal(f.document.activeElement,input);
});

test('activity Back corrects only an offscreen return and respects interaction before or after loading',()=>{
  for(const timing of ['offscreen','visible','interrupted loading','interrupted frame']){
    const f=fixture(),frames=[],moves=[];
    f.link.dataset={activityDate:'2026-12-01T12:00:00Z'};
    let top=345;
    f.link.getBoundingClientRect=()=>({top,bottom:top+100});
    f.document.querySelector=()=>null;
    f.document.readyState='complete';
    f.window.requestAnimationFrame=fn=>frames.push(fn);
    f.window.scrollBy=options=>moves.push(options.top);
    const dispose=f.mountActivity('owner');f.click();dispose();f.back();
    top=timing==='visible'?210:4207;
    const unmount=f.mountActivity('owner',timing!=='interrupted loading');
    if(timing==='interrupted frame')f.window.dispatchEvent(new Event('wheel'));
    while(frames.length)frames.shift()();
    assert.deepEqual(moves,timing==='offscreen'?[4207-345]:[],timing);
    assert.equal(f.document.activeElement,timing==='interrupted loading'?f.body:f.link);
    unmount();
  }
});
