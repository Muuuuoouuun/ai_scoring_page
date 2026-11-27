import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import {harness} from './api-harness.mjs';

test('service ranking is the entry view and every earlier criterion still renders its own table or participation view',async()=>{
  const localRequire=createRequire(import.meta.url);
  const {parse}=localRequire('next/dist/compiled/node-html-parser');
  const {load}=harness();
  const slots={
    '@/components/Ranking':()=>createElement('section',{'data-community':'true'}),
    '@/components/ServicePodium':({full})=>createElement('section',{'data-service-podium':full}),
    '@/components/LandingPodium':()=>null,
    '@/components/LegacyRankingFragment':()=>null,
    '@/components/Link':props=>createElement('a',props),
    '@/components/Icons':localRequire('lucide-react'),
    './ranking.css':{},
  };
  const source=readFileSync(new URL('../app/ranking/page.tsx',import.meta.url),'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
  const page={};
  runInNewContext(outputText,{exports:page,require:id=>slots[id]??(id.startsWith('@/lib/')?load(id.slice(2)):localRequire(id))});
  const realLinks=new Map();
  const modelLinks=new Map();
  for(const view of [undefined,'apps','community','overall','coding','writing','obsolete']){
    const props={searchParams:Promise.resolve({view})};
    const html=renderToStaticMarkup(await page.default(props));
    const isModel=['overall','coding','writing'].includes(view);
    assert.match((await page.generateMetadata(props)).title,isModel?/모델 랭킹/:/서비스 랭킹/);
    assert.match(html,isModel?/<h1>AI 모델 성능 랭킹<\/h1>/:/<h1>AI 서비스 랭킹<\/h1>/);
    assert.match(html,isModel?/aria-label="모델 랭킹 기준"/:/aria-label="서비스 랭킹 기준"/);
    if(isModel){
      assert.match(html,new RegExp('data-metric="'+view+'"'));
      assert.match(html,/id="model-[^"]+" tabindex="-1"/i);
    }else if(view==='community'){
      assert.match(html,/data-community="true"/);
    }else{
      assert.match(html,/data-service-podium="true"/);
      assert.match(html,/id="service-chatgpt" tabindex="-1"/i);
      assert.match(html,/href="\/tools\/chatgpt"/);
      assert.match(html,/href="\/compare\?ids=chatgpt"/);
      for(const row of parse(html).querySelectorAll('.rank-app-table tbody tr')){
        const link=row.querySelector('.rank-related-model');
        const target=link?.getAttribute('href').split('#')[1]??null;
        realLinks.set(row.id.slice('service-'.length),target);
        if(link){
          assert.equal(link.getAttribute('href'),'/ranking?view=overall#'+target);
          modelLinks.set(target,link);
        }
      }
    }
  }
  assert.deepEqual(Object.fromEntries(realLinks),{
    chatgpt:'model-gpt-6.2-astra',gemini:'model-gemini-4-neon',perplexity:null,claude:'model-claude-fable-5.2',
  });
  const modelPage=parse(renderToStaticMarkup(await page.default({searchParams:Promise.resolve({view:'overall'})})));
  for(const [target,link] of modelLinks){
    const row=modelPage.querySelector('[id="'+target+'"]');
    assert.equal(link.querySelector('strong').textContent,row.querySelector('.rank-model-name').textContent.trim());
    assert.equal(link.querySelector('span').textContent,'모델 '+Number(row.querySelector('.rank-number-cell').textContent)+'위');
  }

});
