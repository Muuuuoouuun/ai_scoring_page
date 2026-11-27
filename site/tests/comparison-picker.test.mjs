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

function loadComponent(file,dependencies){
  const source=fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
  const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
  const module={exports:{}};
  vm.runInNewContext(output,{module,exports:module.exports,require:name=>
    name in dependencies?dependencies[name]:name==='react'||name==='react/jsx-runtime'?require(name):{}});
  return module.exports;
}
const picker=loadComponent('app/compare/DirectPicker.tsx',{'@/components/Icons':icons});
const {ToolPicker}=loadComponent('components/ToolComparison.tsx',{
  './Icons':icons,'@/app/compare/DirectPicker':picker,
  '@/lib/catalog':catalogModule,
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
