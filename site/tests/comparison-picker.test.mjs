import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {harness} from './api-harness.mjs';

const require=createRequire(import.meta.url),ts=require('typescript');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const catalogModule=harness().load('lib/catalog'),{catalog}=catalogModule;
const icons=require('lucide-react');

function loadComponent(file,dependencies,globals={}){
  const source=fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
  const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
  const module={exports:{}};
  vm.runInNewContext(output,{...globals,module,exports:module.exports,require:name=>
    name in dependencies?dependencies[name]:name==='react'||name==='react/jsx-runtime'?require(name):{}});
  return module.exports;
}
const picker=loadComponent('app/compare/DirectPicker.tsx',{'@/components/Icons':icons});
const {ToolPicker}=loadComponent('components/ToolComparison.tsx',{
  './Icons':icons,'@/app/compare/DirectPicker':picker,
  '@/lib/catalog':catalogModule,
});

test('returning to the comparison entry restores its activated link once without scrolling',()=>{
  const body={},document={body,activeElement:body};
  const history={state:{router:'keep'},replaceState(value){this.state=value;}};
  const listeners=new Map();
  const window={history,location:{hash:''},addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)};
  class Anchor {
    constructor(href){this.href=href;}
    getAttribute(){return this.href;}
    closest(){return this;}
    focus(options){assert.equal(options.preventScroll,true);document.activeElement=this;}
  }
  const action=new Anchor('/compare?ids=chatgpt,claude#work-choice');
  const section={querySelectorAll:()=>[action]};
  let effect,navigation='navigate';
  const {ComparisonStartingPairs}=loadComponent('components/ComparisonSectionLinks.tsx',{
    react:{...React,useEffect:callback=>{effect=callback;},useRef:()=>({current:section})},
  },{window,document,Element:Anchor,performance:{getEntriesByType:()=>[{type:navigation}]}});
  const tree=ComparisonStartingPairs({children:null});
  const click=overrides=>tree.props.onClick({target:action,button:0,...overrides});
  let dispose=effect();
  click({metaKey:true});click({ctrlKey:true});click({defaultPrevented:true});
  assert.deepEqual(history.state,{router:'keep'});
  click();
  assert.equal(history.state.aisComparisonReturnLink,action.href);
  dispose();
  navigation='back_forward';dispose=effect();
  assert.equal(document.activeElement,action);
  assert.equal(history.state.router,'keep');
  assert.equal(history.state.aisComparisonReturnLink,undefined);
  document.activeElement=body;
  listeners.get('pageshow')({persisted:true});
  assert.equal(document.activeElement,body);
  click();const other=new Anchor('/community');document.activeElement=other;
  listeners.get('pageshow')({persisted:true});
  assert.equal(document.activeElement,other);
  dispose();assert.equal(listeners.size,0);
});

test('Back from the same evidence heading returns to the activated criterion on the visible table',()=>{
  const href='#comparison-sources-notebooklm';
  const page='https://example.com/compare?ids=notebooklm,chatgpt';
  const history={state:{router:'keep'},replaceState(value){this.state=value;}};
  const window={history,location:{href:page,hash:''},addEventListener:(_,fn)=>{onHashChange=fn;},removeEventListener(){}};
  let effect,onHashChange,focused;
  function anchor(criterion,visible){
    return {hash:href,getAttribute:()=>href,closest:()=>({dataset:{criterion}}),
      getClientRects:()=>visible?[{}]:[],focus(options){assert.equal(options.preventScroll,true);focused=this;}};
  }
  const hidden=anchor('pricing',false),pricing=anchor('pricing',true),source=anchor('source',true);
  const table={querySelectorAll:()=>[hidden,pricing,source]};
  const nav={closest:selector=>selector==='.comparison-basics'?table:null,ownerDocument:{activeElement:null}};
  const links=loadComponent('components/ComparisonSectionLinks.tsx',{
    react:{...React,useEffect:fn=>{effect=fn;},useRef:()=>({current:nav})},
  },{window,URL,cancelAnimationFrame(){},requestAnimationFrame:fn=>{fn();return 1;}});
  links.default();
  const dispose=effect();
  const jump=links.ComparisonSourceLink({toolId:'notebooklm',children:'공식 자료'});
  assert.equal(jump.props.href,href);
  jump.props.onClick({currentTarget:pricing,button:0,ctrlKey:true});
  assert.deepEqual(history.state,{router:'keep'});
  for(const origin of [pricing,source,pricing]){
    jump.props.onClick({currentTarget:origin,button:0});
    focused=null;
    onHashChange({oldURL:page+href,newURL:page});
    assert.equal(focused,origin);
    assert.equal(history.state.router,'keep');
  }
  const heading={focus(options){assert.equal(options.preventScroll,true);focused=this;}};
  window.location.href=page+href;
  nav.ownerDocument.activeElement={closest:()=>({href:page+href,ownerDocument:{querySelector:()=>heading}})};
  onHashChange({oldURL:page,newURL:page+href});
  assert.equal(focused,heading);
  nav.ownerDocument.activeElement={closest:()=>null};
  focused=null;
  onHashChange({oldURL:page,newURL:page+href});
  assert.equal(focused,null);
  dispose();
});

test('comparison add and replace use Korean aliases and preserve GET slots before hydration',()=>{
  for(const [ids,changing] of [
    [['chatgpt','claude'],undefined],
    [['claude','chatgpt'],'claude'],
    [['chatgpt','claude','notion'],'claude'],
    [['chatgpt','notion','claude'],'claude'],
  ]){
    const tools=ids.map(id=>catalog.find(tool=>tool.id===id));
    const tree=ToolPicker({tools,changing:tools.find(tool=>tool.id===changing)});
    const form=React.Children.toArray(tree.props.children).find(node=>node.type===picker.SelectionPickerForm);
    const choices=form.props.groups.flatMap(group=>group.choices);
    assert.equal(new Set(choices.map(tool=>tool.id)).size,catalog.length-ids.length);
    assert.ok(choices.every(tool=>!ids.includes(tool.id)));
    assert.ok(choices.find(tool=>tool.id==='gemini').aliases.includes('제미나이'));
    const html=renderToStaticMarkup(form);
    const formTag=html.match(/<form\b[^>]*>/)[0];
    assert.match(formTag,/\bmethod="get"/i);
    assert.match(formTag,/\baction="\/compare"/);
    const selectTag=html.match(/<select\b[^>]*>/)[0];
    assert.match(selectTag,/\bname="ids"/);
    assert.match(selectTag,/\brequired(?:=| |>)/);
    const fields=[...html.matchAll(/<(?:input|select)\b[^>]*name="ids"[^>]*>/g)].map(([tag])=>
      tag.startsWith('<select')?'choice':tag.match(/value="([^"]+)"/)[1]);
    assert.deepEqual(fields,changing?ids.map(id=>id===changing?'choice':id):[...ids,'choice']);
  }
});
