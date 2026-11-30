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
    focus(options){assert.equal(options.preventScroll,true);document.activeElement=this;}
  }
  const link=new Anchor();
  const history={state:{router:true},replaceState(value){this.state=value;}};
  const entry={key:'search-entry',index:2};
  const navigation={currentEntry:entry,activation:{entry,from:null,navigationType:'push'}};
  const listeners=new Map();
  const root={querySelectorAll:()=>[link],addEventListener:(event,fn)=>listeners.set(event,fn),removeEventListener:event=>listeners.delete(event)};
  const exports={};
  const window=Object.assign(new EventTarget(), {history,navigation,location:{hash:''},innerHeight:844});
  const getComputedStyle=element=>element.style;
  vm.runInNewContext(code,{exports,document,window,Element:Anchor,AbortController,getComputedStyle});
  const mount=owner=>exports.enableSearchComparisonReturn(root,owner);
  const click=overrides=>listeners.get('click')({target:link,button:0,...overrides});
  const back=()=>{navigation.activation={entry:{...entry,index:-1},from:{index:3,url:link.href},navigationType:'traverse'};};
  const mountProducts=()=>exports.enableComparisonProductReturn(root);
  const mountModels=()=>exports.enableModelTableReturn(root);
  return {window,body,document,link,entry,history,navigation,mount,mountProducts,mountModels,root,click,back};
}

test('only a normal activation records the public comparison link and preserves router history',()=>{
  const f=fixture();const dispose=f.mount(null);
  for(const event of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1},{defaultPrevented:true}])f.click(event);
  f.link.target='_blank';f.click();
  assert.deepEqual(f.history.state,{router:true});
  f.link.target='';f.click();
  assert.deepEqual({...f.history.state.aisSearchComparisonReturn},{index:f.entry.index,href:f.link.href,owner:null});
  assert.equal(f.history.state.router,true);
  dispose();f.back();
  // WebKit may rebase the filtered search's index when it rebuilds the document on Back.
  f.navigation.currentEntry={index:0};
  f.mount(null);
  assert.equal(f.document.activeElement,f.link);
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
