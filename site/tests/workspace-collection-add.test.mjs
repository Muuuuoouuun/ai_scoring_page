import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {harness} from './api-harness.mjs';

const require=createRequire(import.meta.url);
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),ts=require('typescript');
const api=harness();
function component(file){
  const code=fs.readFileSync(new URL('../components/'+file+'.tsx',import.meta.url),'utf8');
  const compiled=ts.transpileModule(code,{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,
  }}).outputText;
  const loaded={exports:{}};
  vm.runInNewContext(compiled,{module:loaded,exports:loaded.exports,require:name=>{
    if(name.startsWith('@/'))return api.load(name.slice(2));
    if(name==='./Icons')return require('lucide-react');
    if(name.startsWith('./'))return {};
    return require(name);
  }});
  return loaded.exports;
}

const {RecordForm}=component('RecordForm');
const {LibraryCollectionRow}=component('WorkspaceLibraryRows');
const records=['업무 자료','주간 회의'].map((name,i)=>({id:'c'+i,kind:'collection',payload:{name}}));

test('tool creation carries only its explicit collection context; editing keeps the stored selection',()=>{
  for(const [options,expected,first] of [
    [{},'',false],
    [{initialCollectionId:'c1'},'c1',true],
    [{record:{id:'t1',kind:'library',payload:{name:'도구',collection:'c0'}}},'c0',false],
  ]){
    const html=renderToStaticMarkup(React.createElement(RecordForm,{kind:'library',records,onSaved(){},...options}));
    const fields=[...html.matchAll(/업무 모음\s*<select>([\s\S]*?)<\/select>/g)];
    assert.equal(fields.length,1);
    assert.match(fields[0][1],new RegExp('<option value="'+expected+'" selected=""'));
    assert.equal(html.indexOf('업무 모음')<html.indexOf('등록된 도구에서 선택'),first);
  }
});

test('empty and populated rows offer a scoped add while populated rows still open their tools',()=>{
  const cases=[[records[0],[]],[records[1],[{payload:{name:'회의록'}}]]];
  for(const [group,members] of cases){
    let added;
    const row=LibraryCollectionRow({record:group,members,terms:[],onOpen(){},onAdd:id=>{added=id;}});
    const content=renderToStaticMarkup(row);
    assert.ok(content.includes('aria-label="'+group.payload.name+'에 도구 추가"'));
    assert.equal(content.includes('에 담긴 도구 보기'),members.length>0);
    const memberDetails=row.props.children.find(el=>el?.props?.className==='library-details library-members');
    const add=React.Children.toArray(memberDetails.props.children).find(el=>el.type==='button');
    add.props.onClick();
    assert.equal(added,group.id);
  }
});
