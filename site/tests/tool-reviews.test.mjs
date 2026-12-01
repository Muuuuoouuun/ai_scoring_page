import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url),ts=require('typescript');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const tool={id:'claude'};
const sample=(overrides={})=>({axes:{quality:{value:4.2,count:5,distribution:[0,0,1,2,2]}},sample:6,ratedSample:5,tasks:['문서 작성','코딩'],plans:['Free','Pro'],latest:'2026-10-02T11:20:00.000Z',usedAtRange:{earliest:'2026-09-10',latest:'2026-09-29'},recentReviews:[],...overrides});
const nodes=tree=>Array.isArray(tree)?tree.flatMap(nodes):tree&&typeof tree==='object'&&tree.props?[tree,...nodes(tree.props.children)]:[];
const text=tree=>Array.isArray(tree)?tree.map(text).join(''):tree&&typeof tree==='object'&&tree.props?text(tree.props.children):typeof tree==='string'||typeof tree==='number'?String(tree):'';
function loadLibrary(file,fixtures={}){
  const loaded={exports:{}};
  const output=ts.transpileModule(fs.readFileSync(new URL('../lib/'+file+'.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(output,{module:loaded,exports:loaded.exports,require:name=>fixtures[name]??(name.startsWith('./')?loadLibrary(name.slice(2)):require(name)),Date,JSON,console});
  return loaded.exports;
}

const dateFormats=loadLibrary('content',{'./catalog':{catalog:[]},'@/data/guides.json':[],'@/data/events.json':[]});

test('the SSR review entry records a plain related-link activation before hydration and relinquishes it afterward',()=>{
  const markup=harness();markup.render();
  const html=markup.markup();
  assert.match(html,/<script[^>]+src="\/profile-review-entry\.js"/);
  assert.ok(html.indexOf('/profile-review-entry.js')<html.indexOf('data-profile-review-link="related"'));
  const code=fs.readFileSync(new URL('../public/profile-review-entry.js',import.meta.url),'utf8');
  const listeners=new Map();
  const section={addEventListener:(type,fn)=>listeners.set(type,fn),contains:target=>target===link};
  const link={href:'https://ais.example/community?tool=claude',target:'',closest:selector=>selector==='a[data-profile-review-link="related"]'?link:null,getBoundingClientRect:()=>({top:180,bottom:220})};
  const history={state:{router:true},replaceState(value){this.state=value;}};
  const window={history,navigation:{currentEntry:{index:2,key:'review-entry'}},location:{hash:'#reviews'},innerHeight:844};
  const document={currentScript:{parentElement:section,dataset:{owner:'opaque-a'}},
    addEventListener(type,fn,capture){assert.equal(capture,true);listeners.set(type,fn);},
    removeEventListener(type,fn,capture){assert.equal(capture,true);assert.equal(listeners.get(type),fn);listeners.delete(type);}};
  vm.runInNewContext(code,{document,window,AbortController});
  const click=overrides=>listeners.get('click')({target:link,button:0,...overrides});
  const outside={closest:()=>outside};
  for(const event of [{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{button:1},{defaultPrevented:true},{target:{closest:()=>null}},{target:outside}])click(event);
  link.target='_blank';click({});assert.deepEqual(history.state,{router:true});
  link.target='';click({});
  assert.deepEqual(JSON.parse(JSON.stringify(history.state)),{router:true,aisProfileReviewReturn:{
    owner:'opaque-a',index:2,entryKey:'review-entry',href:link.href,position:'related',viewport:{fragment:'reviews',top:180},
  }});
  listeners.get('ais-profile-review-ready')();assert.equal(listeners.has('click'),false);
});

test('intentional input before hydration cancels focus recovery for the matching review history entry',()=>{
  const code=fs.readFileSync(new URL('../public/profile-review-entry.js',import.meta.url),'utf8');
  for(const [owner,event,allowed] of [['A','wheel',false],['A','pointerdown',false],['B','keydown',true],['A',null,true]]){
    const section=new EventTarget();
    const window=Object.assign(new EventTarget(),{navigation:{currentEntry:{index:2}},history:{state:{aisProfileReviewReturn:{owner:'A'}}}});
    const document=Object.assign(new EventTarget(),{currentScript:{parentElement:section,dataset:{owner}}});
    vm.runInNewContext(code,{document,window,AbortController});
    if(event)window.dispatchEvent(new Event(event));
    assert.equal(section.dispatchEvent(new Event('ais-profile-review-ready',{cancelable:true})),allowed);
  }
});

// Run the component's real render/effect logic with separately controlled commits
// and network completions. This exposes the render before a filter's effect runs.
function harness(externalReadingLabel,returnFilters){
  const states=[],effects=[],pending=new Map(),requests=[];
  let cursor=0,dirty=false,tree;
  const hooks={
    useState(initial){const index=cursor++;if(!(index in states))states[index]=typeof initial==='function'?initial():initial;return [states[index],next=>{const value=typeof next==='function'?next(states[index]):next;if(!Object.is(states[index],value)){states[index]=value;dirty=true;}}];},
    useRef(initial){const index=cursor++;return states[index]??={current:initial};},
    useCallback(callback,deps){const index=cursor++,previous=states[index];if(!previous||deps.some((value,i)=>!Object.is(value,previous.deps[i])))states[index]={callback,deps};return states[index].callback;},
    useEffect(effect,deps){const index=cursor++,previous=effects[index];if(!previous||deps.some((value,i)=>!Object.is(value,previous.deps[i])))pending.set(index,{effect,deps});},
  };
  const api=path=>new Promise((resolve,reject)=>requests.push({path,resolve,reject}));
  const loaded={exports:{}};
  const source=fs.readFileSync(new URL('../components/ToolReviews.tsx',import.meta.url),'utf8');
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const localRequire=name=>{
    if(name.endsWith('.css'))return {};
    if(name==='@/lib/search-comparison-return')return {...loadLibrary('search-comparison-return'),profileReviewReturnFilters:()=>returnFilters};
    if(name==='@/lib/scoring'){
      return loadLibrary('scoring');
    }
    return name==='react'?{...React,...hooks}:name==='./Provider'?{api,useApp:()=>({user:null})}:name==='@/components/Link'?{__esModule:true,default:props=>React.createElement('a',props)}:name==='./Icons'?{ArrowRight:()=>null,ChevronDown:()=>null}:name==='@/lib/content'?dateFormats:require(name);
  };
  vm.runInNewContext(code,{module:loaded,exports:loaded.exports,require:localRequire,Error,location:{reload(){assert.fail('Retry must not reload the page');}},console},{filename:'ToolReviews.tsx'});
  const Component=loaded.exports.default;
  function render(commit=true){cursor=0;dirty=false;tree=Component({tool,externalReadingLabel,children:React.createElement('section',{id:'overview'},'공식 기능 개괄')});if(commit)flush();return tree;}
  function flush(){while(pending.size){const updates=[...pending];pending.clear();for(const [index,next] of updates){effects[index]?.cleanup?.();effects[index]={...next,cleanup:next.effect()};}if(dirty)render(false);}}
  function select(name){return nodes(tree).find(node=>node.type==='select'&&node.props['aria-label']===name);}
  return {
    requests,render,flush,get tree(){return tree;},markup:()=>renderToStaticMarkup(tree),text:()=>text(tree),select,
    change(name,value){assert.ok(select(name),`${name} filter must remain available`);select(name).props.onChange({target:{value}});render(false);},
    async settle(){await Promise.resolve();await Promise.resolve();await Promise.resolve();render();},
    retry(){const button=nodes(tree).find(node=>node.type==='button'&&text(node).includes('다시 불러오기'));assert.ok(button,'Score retry must be available');button.props.onClick();render(false);},
    dispose(){for(const effect of effects)effect?.cleanup?.();},
  };
}

test('only still-available task and plan conditions return with the original public review',async()=>{
  for(const [saved,task,plan] of [
    [{task:'문서 작성',plan:'Pro'},'문서 작성','Pro'],
    [{task:'사라진 업무',plan:'Pro'},'','Pro'],
    [{task:'사라진 업무',plan:'종료된 플랜'},'',''],
  ]){
    const h=harness(undefined,saved);h.render();h.requests[0].resolve(sample());await h.settle();
    assert.equal(h.select('평가 업무').props.value,task);
    assert.equal(h.select('평가 플랜').props.value,plan);
    if(task||plan){
      assert.equal(h.requests.length,2);
      const query=new URL(h.requests[1].path,'https://ais.example').searchParams;
      assert.equal(query.get('task'),task);assert.equal(query.get('plan'),plan);
    }else assert.equal(h.requests.length,1);
    h.dispose();
  }
});

test('named native filters and textual loading state are available on first render',()=>{
  const h=harness();h.render();
  assert.ok(h.select('평가 업무'));
  assert.ok(h.select('평가 플랜'));
  assert.match(h.text(),/모든 업무.*모든 플랜/);
  assert.match(h.text(),/불러오고 있습니다/);
  const status=nodes(h.tree).find(node=>node.props.role==='status');
  assert.equal(status.props['aria-live'],'polite');
  assert.equal(h.requests.length,1);
  h.dispose();
});

test('the review condition link opens a focusable group and offers changes only for available conditions',async()=>{
  for(const [tasks,plans,label] of [
    [[],[],'후기 집계 조건 보기'],[['문서 작성'],[],'업무 조건 변경'],[[],['Pro'],'플랜 조건 변경'],
    [['문서 작성'],['Pro'],'업무·플랜 조건 변경'],
  ]){
    const h=harness();h.render();
    h.requests[0].resolve(sample({tasks,plans,sample:0,recentReviews:[]}));await h.settle();
    const target=nodes(h.tree).find(node=>node.props.id==='review-filters');
    const link=nodes(h.tree).find(node=>node.props.href==='#review-filters');
    assert.equal(text(link),label);assert.equal(target.props.tabIndex,-1);
    assert.equal(target.props.role,'group');assert.equal(target.props['aria-labelledby'],'review-filter-title');
    if(!tasks.length&&!plans.length){
      assert.equal(h.select('평가 업무'),undefined);assert.equal(h.select('평가 플랜'),undefined);
      assert.match(text(target),/전체 후기를 기준으로 표시/);
    }else{
      assert.equal(h.select('평가 업무').props.disabled,!tasks.length);
      assert.equal(h.select('평가 플랜').props.disabled,!plans.length);
    }
    h.dispose();
  }
});

test('changing conditions hides old numbers and date before the new request effect commits',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample());await h.settle();
  assert.match(h.text(),/4\.2 \/ 5/);
  h.change('평가 업무','코딩');
  assert.doesNotMatch(h.text(),/4\.2 \/ 5|후기 6건|2026\. 10\. 02/);
  assert.match(h.text(),/코딩.*모든 플랜/);
  assert.match(h.text(),/불러오고 있습니다/);
  assert.equal(h.select('평가 업무').props.value,'코딩');
  assert.deepEqual(nodes(h.select('평가 업무')).filter(node=>node.type==='option').map(node=>text(node)),['모든 업무','문서 작성','코딩']);
  h.flush();assert.equal(h.requests.length,2);
  assert.equal(new URL(h.requests[1].path,'https://example.invalid').searchParams.get('task'),'코딩');
  h.dispose();
});

test('a delayed previous response cannot replace results or options for the current conditions',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample());await h.settle();
  h.change('평가 업무','문서 작성');h.flush();
  h.change('평가 플랜','Pro');h.flush();
  h.requests[2].resolve(sample({axes:{quality:{value:3.1,count:1}},sample:1}));await h.settle();
  h.requests[1].resolve(sample({axes:{quality:{value:4.9,count:4}},sample:4,tasks:['오래된 업무']}));await h.settle();
  assert.match(h.text(),/3\.1 \/ 5/);
  assert.doesNotMatch(h.text(),/4\.9 \/ 5|오래된 업무/);
  assert.equal(h.select('평가 업무').props.value,'문서 작성');
  assert.equal(h.select('평가 플랜').props.value,'Pro');
  h.dispose();
});

test('returning to earlier conditions still waits for a fresh response',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample());await h.settle();
  h.change('평가 업무','코딩');h.flush();
  h.change('평가 업무','');
  assert.doesNotMatch(h.text(),/4\.2 \/ 5|후기 6건|2026\. 10\. 02/);
  assert.match(h.text(),/모든 업무.*불러오고 있습니다/);
  h.flush();h.requests[2].resolve(sample({axes:{quality:{value:3.6,count:4}},sample:4}));await h.settle();
  h.requests[1].resolve(sample({axes:{quality:{value:4.9,count:5}},sample:5}));await h.settle();
  assert.match(h.text(),/3\.6 \/ 5/);
  assert.doesNotMatch(h.text(),/4\.9 \/ 5/);
  h.dispose();
});

test('an error retains options and selection; retry requests only scores for those conditions',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample());await h.settle();
  h.change('평가 업무','코딩');h.flush();h.change('평가 플랜','Pro');h.flush();
  h.requests[2].reject(new Error('평가 연결 실패'));await h.settle();
  assert.match(h.text(),/평가 연결 실패/);
  assert.equal(h.select('평가 업무').props.value,'코딩');
  assert.equal(h.select('평가 플랜').props.value,'Pro');
  assert.ok(nodes(h.select('평가 플랜')).some(node=>node.type==='option'&&text(node)==='Free'));
  h.retry();
  assert.doesNotMatch(h.text(),/평가 연결 실패|4\.2 \/ 5/);
  assert.match(h.text(),/불러오고 있습니다/);
  h.flush();assert.equal(h.requests.length,4);
  assert.equal(h.requests[3].path,h.requests[2].path);
  assert.ok(h.requests.every(request=>request.path.startsWith('/api/scores?')));
  h.requests[3].resolve(sample({axes:{value:{value:2.8,count:4}},sample:4}));await h.settle();
  assert.match(h.text(),/2\.8 \/ 5/);
  assert.match(h.text(),/후기 4건/);
  h.dispose();
});

test('review totals, axis responses and updated date retain their distinct meanings',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample({axes:{quality:{value:4.7,count:1}},sample:3}));await h.settle();
  assert.match(h.text(),/집계 대상 후기 3건/);
  assert.match(h.text(),/후기 갱신일.*2026\. 10\. 02/);
  const quality=nodes(h.tree).find(node=>node.props.className==='score-row'&&text(node).includes('결과 품질'));
  assert.match(text(quality),/응답 1건/);
  assert.match(text(quality),/소수 응답 평균/);
  assert.doesNotMatch(text(quality),/3건/);
  assert.doesNotMatch(h.text(),/사용자 평가 \d+명|최근 사용일|테스트일|신뢰도|순위/);
  assert.match(h.text(),/직접 평가.*미평가/);
  assert.ok(nodes(h.tree).some(node=>node.props.href==='/community?tool=claude'&&text(node).includes('관련 후기')));
  h.dispose();
});

test('zero responses are unassessed and one to four responses are labeled with their real counts',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample({axes:{quality:{value:4,count:0},efficiency:{value:3,count:1},korean:{value:4,count:4},value:{value:4.2,count:5}},sample:5}));await h.settle();
  const rows=nodes(h.tree).filter(node=>node.props.className==='score-row');
  assert.match(text(rows[0]),/응답 0건.*미평가/);
  assert.doesNotMatch(text(rows[0]),/4\.0 \/ 5/);
  assert.match(text(rows[1]),/응답 1건.*소수 응답 평균/);
  assert.match(text(rows[2]),/응답 4건.*소수 응답 평균/);
  assert.match(text(rows[3]),/응답 5건.*4\.2 \/ 5/);
  assert.doesNotMatch(text(rows[3]),/소수 응답 평균/);
  assert.match(text(rows[4]),/응답 0건.*미평가/);
  h.dispose();
});

test('an empty condition offers official features while keeping zero reviews and no updated date',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample());await h.settle();
  h.change('평가 업무','코딩');h.flush();h.requests[1].resolve(sample({axes:{},sample:0,latest:null}));await h.settle();
  assert.match(h.text(),/후기 0건/);
  assert.doesNotMatch(h.text(),/현재 점수 집계에 포함된 최근 후기|점수 입력 후기 0건|집계 방식과 사용일 범위/);
  assert.ok(nodes(h.tree).some(node=>node.props.href==='#features'));
  assert.equal(nodes(h.tree).filter(node=>node.props.className==='score-track').length,0,'No numerical tracks for a wholly unscored condition');
  assert.doesNotMatch(h.text(),/게시일 미확인|사용자 평가 0명|0\.0 \/ 5/);
  h.dispose();
});

test('the first review has one writing action and one group of available reading destinations',async()=>{
  for(const label of ['외부 사용기',undefined]){
    const h=harness(label);h.render();
    h.requests[0].resolve(sample({axes:{},sample:0,recentReviews:[],tasks:[],plans:[]}));await h.settle();
    const section=nodes(h.tree).find(node=>node.props.id==='reviews');
    const links=nodes(section).filter(node=>node.props.href);
    const group=nodes(section).find(node=>node.type==='nav');
    assert.equal(group.props['aria-label'],'후기 관련 자료');
    assert.deepEqual(links.map(link=>[text(link),link.props.href]),[
      ['첫 후기 작성','/community?write=review&tool=claude'],
      ...(label?[[label+' 보기','#profile-external-title']]:[]),
      ['관련 후기와 질문 보기','/community?tool=claude'],['후기 집계 조건 보기','#review-filters'],
    ]);
    assert.equal(nodes(group).filter(node=>node.props.href).length,links.length-1);
    h.dispose();
  }
});

test('a single review action distinguishes the first public review from an empty filtered list',async()=>{
  const h=harness();
  const writeLinks=()=>nodes(h.tree).filter(node=>node.props.href==='/community?write=review&tool=claude').map(text);
  h.render();h.requests[0].resolve(sample({sample:0,recentReviews:[]}));await h.settle();
  assert.deepEqual(writeLinks(),['첫 후기 작성']);
  h.change('평가 업무','코딩');h.flush();h.requests[1].resolve(sample({sample:0,recentReviews:[]}));await h.settle();
  assert.deepEqual(writeLinks(),['후기 작성']);assert.match(h.text(),/선택한 조건에 맞는 후기가 없습니다/);
  h.change('평가 업무','');h.flush();h.requests[2].resolve(sample({sample:1,recentReviews:[]}));await h.settle();
  assert.deepEqual(writeLinks(),['후기 작성']);assert.match(h.text(),/표시할 최근 후기가 없습니다/);
  h.dispose();
});

test('all five sub scores are visible immediately below the direct-assessment tier',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample({axes:{quality:{value:2,count:1,distribution:[0,1,0,0,0]},workflow:{value:5,count:1,distribution:[0,0,0,0,1]}}}));await h.settle();
  const summary=nodes(h.tree).find(node=>node.props.className==='review-summary-axes');
  assert.ok(summary,'Five sub scores must be distinct from distribution detail');
  assert.match(text(summary),/結果品質|결과 품질/);
  assert.match(text(summary),/작업 효율/);
  assert.match(text(summary),/한국어.*비용 대비.*작업 연결.*5\.0 \/ 5/);
  const tier=nodes(h.tree).find(node=>node.props.className==='service-tier');
  assert.match(text(tier),/직접 평가 티어.*미평가/);
  assert.doesNotMatch(text(tier),/5\.0|추천|S티어|A티어/,'A user mean cannot turn into a vetted editorial tier');
  assert.ok(h.text().indexOf(text(tier))<h.text().indexOf(text(summary)));
  assert.equal(nodes(h.tree).filter(node=>node.type==='details').some(node=>nodes(node).includes(summary)),false,'Sub scores must not require disclosure');
  assert.ok(nodes(h.tree).some(node=>node.type==='details'&&text(node).includes('전체 항목')));
  h.dispose();
});

test('official overview stays between score summary and visible original-review cards',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample({recentReviews:[{id:'review-rich',title:'보고서 초안에 활용',author:'문서 사용자',excerpt:'근거를 확인하며 초안을 다듬었습니다.',affiliation:'sponsored',task:'보고서 작성',plan:'Pro',usedAt:'2026-09-29',updatedAt:'2026-10-02T11:20:00.000Z',ratings:{quality:4}}]}));await h.settle();
  const all=nodes(h.tree),summary=all.find(node=>node.props.className==='review-summary-axes'),overview=all.find(node=>node.props.id==='overview'),review=all.find(node=>node.type==='article'&&node.props.className==='user-review-card');
  assert.ok(review,'Original-review cards must be visible without opening the methodology disclosure');
  assert.ok(all.indexOf(summary)<all.indexOf(overview)&&all.indexOf(overview)<all.indexOf(review));
  assert.match(text(review),/문서 사용자.*제품·비용 지원받음.*보고서 초안에 활용.*근거를 확인하며 초안을 다듬었습니다/);
  assert.match(text(review),/보고서 작성.*Pro.*사용일.*2026\. 09\. 29/);
  assert.ok(nodes(review).some(node=>node.props.href==='/community/review-rich'));
  assert.ok(!all.some(node=>node.type==='details'&&nodes(node).includes(review)));
  h.change('평가 업무','코딩');
  assert.doesNotMatch(h.text(),/보고서 초안에 활용|문서 사용자|근거를 확인하며/,'Old review evidence must disappear with old scores before the next effect commits');
  h.dispose();
});

test('distribution and included review links explain the source without mixing update and use dates',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample({recentReviews:[{id:'review-1',title:'문서 작성 경험',task:'문서 작성',plan:'Pro',usedAt:'2026-09-29',updatedAt:'2026-10-02T11:20:00.000Z',ratings:{quality:4}}]}));await h.settle();
  assert.match(h.text(),/점수 입력 후기 5건/);
  assert.match(h.text(),/사용일 범위.*2026\. 09\. 10.*2026\. 09\. 29/);
  const distribution=nodes(h.tree).find(node=>node.props.className==='review-distribution');
  assert.ok(distribution);
  assert.match(text(distribution),/1점.*0건.*2점.*0건.*3점.*1건.*4점.*2건.*5점.*2건/);
  assert.ok(nodes(h.tree).some(node=>node.props.href==='/community/review-1'&&text(node).includes('문서 작성 경험')));
  assert.match(h.text(),/후기 갱신일.*2026\. 10\. 02/);
  h.dispose();
});

test('the latest score and each review show the Seoul update day while the reported use date stays literal',async()=>{
  const updatedAt='2026-12-31T15:00:00.000Z',usedAt='2026-12-31';
  const h=harness();h.render();
  h.requests[0].resolve(sample({latest:updatedAt,usedAtRange:{earliest:usedAt,latest:usedAt},
    recentReviews:[{id:'new-year',title:'연말 사용기',usedAt,updatedAt,ratings:{}}]}));
  await h.settle();
  const times=nodes(h.tree).filter(node=>node.type==='time');
  assert.deepEqual(times.filter(node=>node.props.dateTime===updatedAt).map(text),['2027. 01. 01','2027. 01. 01']);
  assert.deepEqual(times.filter(node=>node.props.dateTime===usedAt).map(text),['2026. 12. 31','2026. 12. 31','2026. 12. 31']);
  h.dispose();
});

test('recommended member posts use their Seoul creation day and external articles keep their published date',async()=>{
  const post={id:'new-year',title:'회원 사용기',body:'사용 경험',author:'작성자',affiliation:'none',created_at:'2026-12-31T15:00:00.000Z'};
  const reading={title:'외부 리뷰',summary:'사용 사례',author:'필자',outlet:'매체',publishedAt:'2026-12-31',sourceUrl:'https://example.invalid/article'};
  const loaded={exports:{}};
  const source=fs.readFileSync(new URL('../components/ComparisonReviewPicks.tsx',import.meta.url),'utf8');
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const fixtures={
    './Link':{__esModule:true,default:props=>React.createElement('a',props)},
    './Icons':{ArrowRight:()=>null,ArrowUpRight:()=>null},
    '@/lib/community-posts':{readCommunityPosts:async({tool})=>tool==='gemini'?[post]:[]},
    '@/lib/external-readings':{readingForTool:()=>reading,readingLabel:()=>'외부 사용기'},
    '@/lib/content':dateFormats,
  };
  vm.runInNewContext(code,{module:loaded,exports:loaded.exports,require:name=>fixtures[name]??require(name)});
  const markup=renderToStaticMarkup(await loaded.exports.default({tools:[{id:'gemini',name:'Gemini'},{id:'notion',name:'Notion'}]}));
  assert.match(markup,/<time dateTime="2026-12-31T15:00:00.000Z">2027[.] 01[.] 01 작성<\/time>/i);
  assert.match(markup,/<time dateTime="2026-12-31">2026[.] 12[.] 31 게시<\/time>/i);
});

test('fractional responses remain visible outside exact integer distribution bins',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample({axes:{quality:{value:3.8,count:2,distribution:[0,0,0,0,1],fractionalCount:1}}}));await h.settle();
  assert.match(h.text(),/소수점 응답 1건/);
  assert.match(h.text(),/정수 점수 분포와 별도로/);
  h.dispose();
});

test('tool detail keeps official sources, member reviews and the external reading in distinct sections',async()=>{
  const ToolReviews=()=>null,ReadingCard=()=>null,Link=props=>React.createElement('a',props),empty=()=>null;
  const reading=require('../data/comparison-review-reading.json').find(item=>item.toolId==='claude');
  const fixture={id:'claude',name:'Claude',category:'chat',kind:'assistant',summary:'소개',description:'상세 소개',useCases:[],features:[],limitations:[],platforms:[],latestUpdate:{title:'소식',summary:'요약'}};
  const loaded={exports:{}};
  const source=fs.readFileSync(new URL('../app/tools/[id]/page.tsx',import.meta.url),'utf8');
  const options={compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}};
  const code=ts.transpileModule(source,options).outputText;
  const nav={exports:{}};
  const navSource=fs.readFileSync(new URL('../components/ProfileSectionNav.tsx',import.meta.url),'utf8');
  vm.runInNewContext(ts.transpileModule(navSource,options).outputText,{module:nav,exports:nav.exports,require});
  const fixtures={
    '@/components/Link':{__esModule:true,default:Link},
    '@/components/InPageJump':{__esModule:true,default:Link},
    'next/navigation':{notFound(){assert.fail('Known tool must render');}},
    '@/lib/catalog':{findTool:()=>fixture,similarTools:()=>[],catalog:[fixture],kindLabels:{assistant:'도우미'},categories:{chat:'대화'}},
    '@/lib/content':{guides:[],dateLabel:()=>''},
    '@/lib/profile-features':{profileFeatures:()=>[],featureAnchor:()=>''},
    '@/lib/external-readings':{readingForTool:id=>id===reading.toolId?reading:undefined,readingLabel:()=>'외부 사용기'},
    '@/components/CommunityReading':{ReadingCard},
    './profile.css':{},
    '@/components/ToolUI':{ToolLogo:empty,ToolCard:empty,SaveTool:empty,CompareButton:empty},
    '@/components/Icons':{ArrowRight:empty,ArrowUpRight:empty,Check:empty,Info:empty},
    '@/components/ToolReviews':{__esModule:true,default:ToolReviews},
    '@/lib/tool-genres':{toolGenres:()=>[],genreLabels:{}},
    '@/components/ToolFeatures':{__esModule:true,default:empty},
    '@/components/ProfileSectionNav':nav.exports,
    '@/components/ToolEditorial':{__esModule:true,default:empty},
    '@/components/ProfilePrice':{ProfilePrice:empty,ProfilePriceDetails:empty},
    '@/components/UpdateMeta':{__esModule:true,default:empty},
    '@/components/ServiceBrief':{__esModule:true,default:empty},
    '@/app/service-brief.css':{},
  };
  vm.runInNewContext(code,{module:loaded,exports:loaded.exports,require:name=>fixtures[name]||require(name)});
  const tree=await loaded.exports.default({params:Promise.resolve({id:'claude'})});
  const sections=nodes(tree).filter(node=>node.type==='section'&&['overview','reviews','feature-details'].includes(node.props.id));
  assert.deepEqual(sections.map(node=>node.props.id),['overview','feature-details']);
  assert.equal(nodes(tree).filter(node=>node.type===ToolReviews).length,1);
  const all=nodes(tree);
  const position=id=>all.findIndex(node=>node.props.id===id);
  assert.ok(position('overview')<position('features')&&position('features')<position('official'));
  assert.ok(position('official')<all.findIndex(node=>node.type===ToolReviews));
  const external=all.find(node=>node.type==='aside'&&node.props['aria-labelledby']==='profile-external-title');
  assert.ok(external);
  assert.equal(text(nodes(external).find(node=>node.type==='h2')),'외부 사용기');
  assert.equal(nodes(external).find(node=>node.type===ReadingCard)?.props.reading,reading);
  assert.ok(all.indexOf(external)>all.findIndex(node=>node.type===ToolReviews));
  assert.ok(all.indexOf(external)<position('related'));
  const navElement=all.find(node=>node.type===nav.exports.default);
  assert.ok(navElement);
  assert.equal(navElement.props.hasExternalReading,true);
  assert.equal(all.find(node=>node.type===ToolReviews).props.externalReadingLabel,'외부 사용기');
  const navigation=renderToStaticMarkup(navElement);
  assert.match(navigation,/<a href="#reviews">후기·외부 글<\/a>/);
  fixtures['@/lib/external-readings'].readingForTool=()=>undefined;
  const unavailable=nodes(await loaded.exports.default({params:Promise.resolve({id:'claude'})}));
  assert.ok(!unavailable.some(node=>node.props.id==='profile-external-title'));
  assert.equal(unavailable.find(node=>node.type===ToolReviews).props.externalReadingLabel,undefined);
  const fallback=renderToStaticMarkup(unavailable.find(node=>node.type===nav.exports.default));
  assert.ok(fallback.includes('aria-label="사용자 후기"'));
  assert.ok(!fallback.includes('외부 글'));
  for(const id of ['features','official','pricing','ratings','reviews','related'])assert.ok(navigation.includes('href="#'+id+'"'));
});

test('the review heading links to an available external reading in both loading and empty states',async()=>{
  for(const label of [undefined,'외부 도입 사례']){
    const h=harness(label);
    h.render();
    const links=()=>nodes(h.tree).filter(node=>node.props.href==='#profile-external-title');
    assert.equal(links().length,label?1:0);
    h.requests[0].resolve(sample({sample:0,ratedSample:0,recentReviews:[]}));
    await h.settle();
    assert.equal(links().length,label?1:0);
    if(label)assert.equal(text(links()[0]),label+' 보기');
  }
});

test('replacing a focused review link keeps focus only on the same reading or community destination',async()=>{
  for(const href of ['#profile-external-title','/community?tool=claude'])for(const focus of ['reading','elsewhere','moved','body']){
    const h=harness('외부 사용기');
    h.render();
    const link=()=>nodes(h.tree).find(node=>node.props.href===href);
    const doc={body:{},activeElement:null};
    const outgoing={ownerDocument:doc};
    const elsewhere={};
    doc.activeElement=focus==='elsewhere'?elsewhere:focus==='body'?doc.body:outgoing;
    assert.equal(typeof link().props.ref,'function');
    const detach=link().props.ref(outgoing);
    h.requests[0].resolve(sample({axes:{},sample:0,recentReviews:[],tasks:[],plans:[]}));
    await h.settle();
    detach();
    if(doc.activeElement===outgoing)doc.activeElement=focus==='moved'?elsewhere:doc.body;
    const incoming={ownerDocument:doc,focus(){doc.activeElement=this;}};
    link().props.ref(incoming);
    assert.equal(doc.activeElement,focus==='reading'?incoming:focus==='body'?doc.body:elsewhere);
    h.dispose();
  }
});

test('official metadata keeps source-specific verification dates and availability labels',()=>{
  const loaded={exports:{}};
  const source=fs.readFileSync(new URL('../components/UpdateMeta.tsx',import.meta.url),'utf8');
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(code,{module:loaded,exports:loaded.exports,require:name=>name==='@/lib/content'?{dateLabel:value=>value||'게시일 미확인'}:require(name)});
  const Component=loaded.exports.default;
  const update={title:'릴리스 노트',sourceUrl:'https://support.claude.com/en/articles/12138966-release-notes',publishedAt:'2026-10-20',checkedAt:'2026-10-22',statusLabel:'순차 제공',rollout:'계정별 제공'};
  const tree=Component({update,checkedAt:'2026-09-12'});
  assert.match(text(tree),/게시 2026-10-20 · 확인 2026-10-22/);
  assert.doesNotMatch(text(tree),/2026-09-12/);
  assert.ok(nodes(tree).some(node=>node.props.title==='계정별 제공'&&text(node)==='순차 제공'));
  const fallback=Component({update:{publishedAt:null},checkedAt:'2026-09-12',compact:true});
  assert.equal(text(fallback),'게시일 미확인 · 확인 2026-09-12');
  const links=node=>nodes(node).filter(item=>item.type==='a');
  const indexed=Component({update,checkedAt:'2026-09-12',sourcePublisher:'Anthropic'});
  const [sourceLink]=links(indexed);
  assert.equal(links(indexed).length,1);
  assert.equal(sourceLink.props.href,update.sourceUrl);
  assert.match(sourceLink.props['aria-label'],/Anthropic 공식 원문 · 릴리스 노트/);
  assert.equal(sourceLink.props.target,'_blank');
  assert.match(sourceLink.props.rel,/noreferrer/);
  assert.match(text(indexed),/게시 2026-10-20 · 확인 2026-10-22/);
  assert.equal(links(tree).length,0,'metadata without a publisher stays plain text');
  assert.equal(links(Component({update,checkedAt:'2026-09-12',sourcePublisher:'Anthropic',compact:true})).length,0,'compact metadata lives inside the homepage link');
});

test('selected filters remain available when the next response omits their options',async()=>{
  const h=harness();h.render();h.requests[0].resolve(sample());await h.settle();
  h.change('평가 업무','코딩');h.flush();h.change('평가 플랜','Pro');h.flush();
  h.requests[2].resolve(sample({tasks:[],plans:[]}));await h.settle();
  assert.ok(nodes(h.select('평가 업무')).some(node=>node.type==='option'&&text(node)==='코딩'));
  assert.ok(nodes(h.select('평가 플랜')).some(node=>node.type==='option'&&text(node)==='Pro'));
  assert.equal(h.select('평가 업무').props.value,'코딩');
  assert.equal(h.select('평가 플랜').props.value,'Pro');
  h.dispose();
});
