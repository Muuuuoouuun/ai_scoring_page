import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import {harness} from './api-harness.mjs';

const localRequire=createRequire(import.meta.url);
const {parse}=localRequire('next/dist/compiled/node-html-parser');

function loadComponent(path,resolve){
  const source=readFileSync(new URL(path,import.meta.url),'utf8');
  const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
  const component={};
  runInNewContext(outputText,{exports:component,require:resolve});
  return component;
}

test('the model chart gives each linked model its own difference from the correct benchmark',()=>{
  const ranking=harness().load('lib/model-rankings');
  const modelRankings={...ranking.modelRankings};
  const modules={'./Link':props=>createElement('a',props),'./Icons':localRequire('lucide-react'),
    './podium.css':{},'./model-performance.css':{},'@/lib/model-rankings':{...ranking,modelRankings}};
  const {default:Podium}=loadComponent('../components/LandingPodium.tsx',id=>modules[id]??localRequire(id));
  const render=metric=>parse(renderToStaticMarkup(createElement(Podium,{metric,full:true})));
  for(const [metric,snapshot] of Object.entries(modelRankings)){
    const chart=render(metric),rows=chart.querySelectorAll('.model-performance-row');
    assert.equal(rows.length,3);
    const instructions=chart.querySelector('.model-performance-list').getAttribute('aria-describedby');
    assert.match(chart.querySelector('#'+instructions).textContent,/모델명.*표의 상세 지표/);
    for(const [index,row] of rows.entries()){
      const model=snapshot.results[index],label=row.querySelector('.model-performance-meta > :last-child').textContent;
      assert.equal(row.getAttribute('href'),'#model-'+model.id);
      assert.ok(label);
      assert.ok(row.getAttribute('aria-label').includes(label));
      assert.ok(row.getAttribute('aria-label').includes('표에서 상세 지표 보기'));
      assert.equal(row.querySelector('img').getAttribute('src'),ranking.modelFamilies[model.family].mark);
    }
    assert.equal(chart.querySelector('footer a').getAttribute('href'),snapshot.sourceUrl);
  }
  function differences(metric,scores){
    const snapshot=ranking.modelRankings[metric];
    modelRankings[metric]={...snapshot,results:scores.map((score,i)=>({...snapshot.results[i],score}))};
    const chart=render(metric),bars=chart.querySelectorAll('.model-performance-bar');
    for(const [index,bar] of bars.entries()){
      assert.equal(bar.hasAttribute('data-below-average'),metric!=='overall'&&Number(scores[index].toFixed(1))<100);
      if(scores[index]===0)assert.match(bar.getAttribute('style'),/width:0%/);
    }
    return chart.querySelectorAll('.model-performance-meta > :last-child').map(el=>el.textContent);
  }
  assert.deepEqual(differences('overall',[100,100,99.98]),['1위 기준','1위와 같은 점수','1위와 0.1점 미만 차']);
  assert.deepEqual(differences('writing',[132.5,131,100]),['평균 대비 +32.5','평균 대비 +31','모델 평균과 같음']);
  assert.deepEqual(differences('coding',[100.04,99.91,0]),['모델 평균과 같음','평균 대비 −0.1','평균 대비 −100']);
});

test('the service podium previews the next distinct place after ties, only on the ranking page',()=>{
  const {load}=harness();
  const {rankByCount}=load('lib/count-ranking');
  const items=[10,8,6,6,4,4].map((ratingCount,index)=>({
    ratingCount, averageRating:ratingCount/2, toolId:'app-'+index, name:'App '+index, artwork:'/app-'+index+'.png',
  }));
  const storeRankings={apps:[],ratings:[]};
  const anchor=props=>createElement('a',props);
  const modules={'./Link':anchor,'./InPageJump':anchor,'./Icons':localRequire('lucide-react'),'./podium.css':{},
    '@/lib/app-store-ranking':{storeRankings,storeCheckedAt:'2026-11-28',storeSourceUrl:'/source'}};
  modules['./StoreLeaderLink']=loadComponent('../components/StoreLeaderLink.tsx',id=>modules[id]??localRequire(id));
  const {default:Podium}=loadComponent('../components/ServicePodium.tsx',id=>modules[id]??localRequire(id));
  for(const view of ['apps','ratings']){
    const render=(count,full)=>{
      storeRankings[view]=rankByCount(items.slice(0,count),item=>view==='apps'?item.ratingCount:item.averageRating);
      return parse(renderToStaticMarkup(createElement(Podium,{view,full})));
    };
    for(const count of [0,2,3,4])assert.equal(render(count,true).querySelector('.rank-next-service'),null);
    assert.equal(render(6,false).querySelector('.rank-next-service'),null);
    const podium=render(6,true);
    assert.equal(podium.querySelector('.rank-service-ties a').getAttribute('href'),'#service-app-3');
    const next=podium.querySelector('.rank-next-service');
    assert.equal(next.getAttribute('href'),'#service-app-4');
    assert.equal(next.querySelector('small').textContent,'공동 5위');
    assert.equal(next.querySelector('b').textContent,view==='apps'?'4건':'2.00점');
  }
});

test('the home podium links the other metric to its leader or the table for a tie',()=>{
  const {load}=harness();
  const storeRankings={...load('lib/app-store-ranking').storeRankings};
  const modules={'./Icons':localRequire('lucide-react'),'./Link':props=>createElement('a',props),
    '@/lib/app-store-ranking':{storeRankings}};
  modules['./StoreLeaderLink']=loadComponent('../components/StoreLeaderLink.tsx',id=>modules[id]??localRequire(id));
  modules['./InPageJump']=modules['./Link'];
  modules['./podium.css']={};
  modules['@/lib/app-store-ranking'].storeCheckedAt='2026-12-01';
  const {default:Podium}=loadComponent('../components/ServicePodium.tsx',id=>modules[id]??localRequire(id));
  const home=()=>parse(renderToStaticMarkup(createElement(Podium,{view:'apps'})));
  const render=()=>home().querySelector('.rank-other-leader');
  assert.deepEqual(home().querySelectorAll('.rank-home-navigation a').map(link=>link.getAttribute('href')),['/ranking','/ranking?view=overall']);
  assert.equal(home().querySelector('.rank-service-order .rank-basis-sort').getAttribute('href'),'/ranking?view=ratings');
  const first=storeRankings.ratings[0].item;
  assert.equal(render().getAttribute('href'),'/ranking?view=ratings#service-'+first.toolId);
  assert.equal(render().querySelector('b').textContent,first.averageRating.toFixed(2)+'점');
  assert.equal(render().querySelector('.rank-other-result > span').textContent,'최고 별점');
  assert.equal(render().querySelector('.rank-other-action').textContent.trim(),'별점순 보기');
  assert.match(render().getAttribute('aria-label'),/평균 별점 1위/);
  storeRankings.ratings=storeRankings.ratings.slice(0,2).map(entry=>({...entry,rank:1}));
  const tied=render();
  assert.equal(tied.getAttribute('href'),'/ranking?view=ratings#service-report-heading');
  assert.match(tied.textContent,/공동 최고 별점/);
  assert.match(tied.getAttribute('aria-label'),/평균 별점 공동 1위/);
  assert.equal(tied.querySelector('strong').textContent,storeRankings.ratings.map(entry=>entry.item.name).join(' · '));
  storeRankings.ratings=[];
  assert.equal(render(),null);
});

test('service ranking is the entry view and every earlier criterion still renders its own table or participation view',async()=>{
  const {load}=harness();
  const slots={
    '@/components/Ranking':()=>createElement('section',{'data-community':'true'}),
    '@/components/RankMeasureToggle':loadComponent('../components/RankMeasureToggle.tsx',id=>id==='./Icons'?localRequire('lucide-react'):localRequire(id)),
    '@/components/ModelTableRegion':loadComponent('../components/ModelTableRegion.tsx',id=>id.startsWith('@/lib/')?load(id.slice(2)):localRequire(id)),
    '@/components/StoreLeaderLink':loadComponent('../components/StoreLeaderLink.tsx',id=>id==='./Icons'?localRequire('lucide-react'):id==='./Link'?(props=>createElement('a',props)):id.startsWith('@/lib/')?load(id.slice(2)):localRequire(id)),
    '@/components/ServicePodium':({full})=>createElement('section',{'data-service-podium':full}),
    '@/components/InPageJump':props=>createElement('a',props),
    '@/components/LandingPodium':()=>null,
    '@/components/LegacyRankingFragment':()=>null,
    '@/components/Link':props=>createElement('a',props),
    '@/components/Icons':localRequire('lucide-react'),
    './ranking.css':{},
  };
  const page=loadComponent('../app/ranking/page.tsx',id=>slots[id]??(id.startsWith('@/lib/')?load(id.slice(2)):localRequire(id)));
  const realLinks=new Map();
  const modelLinks=new Map();
  for(const view of [undefined,'apps','ratings','community','overall','coding','writing','obsolete']){
    const props={searchParams:Promise.resolve({view})};
    const html=renderToStaticMarkup(await page.default(props));
    const isModel=['overall','coding','writing'].includes(view);
    const fallback=parse(parse(html).querySelector('noscript')?.innerHTML ?? '');
    assert.equal(fallback.querySelector('#rank-table')?.getAttribute('href'),
      view===undefined ? '/ranking?view=overall#rank-table' : undefined);
    assert.match((await page.generateMetadata(props)).title,isModel?/모델 랭킹/:/서비스 랭킹/);
    assert.match(html,isModel?/<h1>AI 모델 성능 랭킹<\/h1>/:/<h1>AI 서비스 랭킹<\/h1>/);
    assert.match(html,isModel?/aria-label="모델 랭킹 기준"/:/aria-label="서비스 랭킹 기준"/);
    if(isModel){
      assert.match(html,new RegExp('data-metric="'+view+'"'));
      assert.match(html,/id="model-[^"]+" tabindex="-1"/i);
      const rows=parse(html).querySelectorAll('.rank-model-table tbody tr');
      const guide=parse(html).querySelector('.rank-score-guide');
      const measureForm=parse(html).querySelector('.rank-measures-toggle');
      assert.equal(measureForm.querySelector('button').getAttribute('aria-expanded'),'false');
      assert.equal(measureForm.querySelector('input[name="view"]').getAttribute('value'),view);
      assert.equal(measureForm.querySelector('input[name="measures"]').getAttribute('value'),'1');
      const expandedHtml=renderToStaticMarkup(await page.default({searchParams:Promise.resolve({view,measures:'1'})}));
      const expandedForm=parse(expandedHtml).querySelector('.rank-measures-toggle');
      assert.equal(expandedForm.querySelector('button').getAttribute('aria-expanded'),'true');
      assert.equal(expandedForm.querySelector('input[name="measures"]'),null);
      assert.equal(guide.querySelector('summary .rank-guide-action').textContent,'점수 읽는 법');
      assert.deepEqual(guide.querySelectorAll('dt').map(term=>term.textContent),view==='overall'
        ? ['지능 점수','AA 원점수','답변 선호도'] : [view==='coding'?'코딩 점수':'글쓰기 점수','답변 선호도','벤치마크 수']);
      for(const row of rows){
        const image=row.querySelector('.rank-model-identity > img');
        assert.equal(row.querySelector('.rank-model-maker').textContent,image.getAttribute('alt')+' 모델');
        const id=row.querySelector('.rank-model-service').getAttribute('href').split('/').pop();
        const entry=load('lib/app-store-ranking').storeRankings.apps.find(({item})=>item.toolId===id);
        const detail=row.querySelector('.rank-model-service');
        const artwork=detail.querySelector('img');
        assert.equal(artwork?.getAttribute('src'),entry?.item.artwork);
        if(artwork)assert.equal(artwork.getAttribute('alt'),'');
        assert.deepEqual(row.querySelectorAll('.rank-measure-key[aria-hidden=true]').map(label=>label.textContent),
          view==='overall'?['AA 원점수','Arena 선호도']:['Arena 선호도','벤치마크 수']);
        const name=load('lib/catalog').findTool(id).name+(entry?' 앱':' 서비스');
        assert.equal(detail.textContent.trim(),name);
        assert.equal(detail.getAttribute('aria-label'),name+' 상세');
        const standing=row.querySelector('.rank-app-standing');
        assert.equal(Boolean(standing),Boolean(entry));
        if(entry){
          assert.equal(standing.getAttribute('href'),'/ranking?view=apps#service-'+id);
          assert.equal(standing.textContent.replace(/\s+/g,' '),'앱 평가 수 '+(entry.tied?'공동 ':'')+entry.rank+'위 보기');
        }
      }
    }else if(view==='community'){
      assert.match(html,/data-community="true"/);
    }else{
      assert.match(html,/data-service-podium="true"/);
      assert.match(html,/id="service-chatgpt" tabindex="-1"/i);
      assert.match(html,/href="\/tools\/chatgpt"/);
      assert.match(html,/href="\/compare\?ids=chatgpt"/);
      const table=parse(html).querySelector('.rank-app-table');
      const rows=table.querySelectorAll('tbody tr');
      const byRating=view==='ratings';
      const guide=parse(html).querySelector('.rank-measures-guide');
      assert.deepEqual(guide.querySelectorAll('dt').map(term=>term.textContent),['평가 수','별점','관련 모델']);
      assert.equal(guide.textContent.includes('공동 순위'),byRating);
      assert.equal(table.getAttribute('aria-labelledby'),'service-report-heading');
      const otherLeader=parse(html).querySelector('.rank-other-leader');
      assert.equal(otherLeader.getAttribute('href'),byRating?'/ranking?view=apps#service-chatgpt':'/ranking?view=ratings#service-perplexity');
      assert.equal(otherLeader.querySelector('strong').textContent,byRating?'ChatGPT':'Perplexity');
      assert.equal(otherLeader.querySelector('.rank-other-action').textContent.trim(),'순위 보기');
      assert.equal(otherLeader.querySelector('.rank-other-result > span').textContent,byRating?'평가 수 1위':'별점 1위');
      assert.equal(table.getAttribute('data-sort'),byRating?'ratings':'apps');
      assert.equal(table.querySelectorAll('th[aria-sort="descending"]').length,1);
      assert.match(table.querySelector('th[aria-sort="descending"]').textContent,byRating?/별점/:/평가 수/);
      const sort=table.querySelector('.rank-sort-link');
      assert.equal(sort.getAttribute('href'),'/ranking?view='+(byRating?'apps':'ratings')+'#service-report-heading');
      assert.equal(sort.getAttribute('aria-label'),byRating?'평가 수 많은 순으로 정렬':'별점 높은 순으로 정렬');
      assert.equal(parse(html).querySelector('#service-report-heading').getAttribute('tabindex'),'-1');
      assert.equal(rows[0].id,byRating?'service-perplexity':'service-chatgpt');
      for(const row of rows){
        assert.deepEqual(row.querySelectorAll('.rank-cell-label[aria-hidden=true]').map(label=>label.textContent),['평가 수','별점']);
        const link=row.querySelector('.rank-related-model');
        const target=link?.getAttribute('href').split('#')[1]??null;
        assert.equal(Boolean(row.querySelector('.rank-model-unlisted')),!link);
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
    assert.equal(link.querySelector('strong').textContent,row.querySelector('.rank-model-name strong').textContent.trim());
    assert.equal(link.querySelector('span').textContent,'모델 '+Number(row.querySelector('.rank-number-cell').textContent)+'위');
  }

});

test('equal visible App Store ratings share their rank independently of review count',()=>{
  const snapshot={items:[
    {toolId:'chatgpt',ratingCount:7,averageRating:4.812},
    {toolId:'gemini',ratingCount:15,averageRating:4.814},
    {toolId:'claude',ratingCount:20,averageRating:4.702},
    {toolId:'perplexity',ratingCount:0,averageRating:0},
  ]};
  const {load}=harness(undefined,{jsonFixtures:{'data/assistant-store-ratings.json':snapshot}});
  const {storeRankings}=load('lib/app-store-ranking');
  assert.deepEqual(Array.from(storeRankings.apps,entry=>entry.item.toolId),['claude','gemini','chatgpt']);
  assert.deepEqual(Array.from(storeRankings.ratings,entry=>[entry.rank,entry.tied]),[[1,true],[1,true],[3,false]]);
});
