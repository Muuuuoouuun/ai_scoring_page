import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import {harness} from './api-harness.mjs';

test('initial page and GET share published content, thread order and request-scoped ownership',async()=>{
  const h=harness();
  const {initialCommunity}=h.load('lib/community-posts');
  const insert=h.sql.prepare('INSERT INTO posts(id,user_id,author,kind,tool_id,parent_id,title,body,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
  const add=(id,owner,parent,status,date)=>insert.run(id,owner,'공개 이름',parent?'reply':'discussion','test-tool',parent,'제목','본문',status,date,date);
  add('root','private-identifier',null,'published','2026-01-01');
  add('hidden','other-owner',null,'hidden','2026-01-02');
  add('later','other-owner','root','published','2026-01-03');
  add('earlier','private-identifier','root','published','2026-01-02');
  add('moderated','other-owner','root','hidden','2026-01-04');
  const api=async query=>(await (await h.community.GET(new Request('https://example.invalid/api/community?'+query))).json()).posts;
  for(const viewer of [null,{userId:'private-identifier'}]){
    h.user(viewer);
    const initial=await initialCommunity({tool:'test-tool'});
    assert.equal(JSON.stringify(initial.posts),JSON.stringify(await api('tool=test-tool')));
    assert.equal(initial.posts.length,1);
    assert.equal(initial.posts[0].mine,!!viewer);
    assert.equal(initial.posts[0].replies,2);
    const thread=await initialCommunity({threadId:'root'});
    assert.equal(JSON.stringify(thread.parent),JSON.stringify((await api('id=root'))[0]));
    assert.equal(JSON.stringify(thread.posts),JSON.stringify(await api('parent=root')));
    assert.equal(thread.posts.map(row=>row.id).join(','),'earlier,later');
    assert.doesNotMatch(JSON.stringify([initial,thread]),/private-identifier|other-owner|user_id/);
  }
  h.sql.prepare("UPDATE posts SET status='deleted' WHERE id='root'").run();
  const deleted=await initialCommunity({threadId:'root'});
  assert.equal(deleted.parent,null);
  assert.equal(deleted.posts.length,2);
});

test('server read failure is distinguishable from an empty result and can be retried',async()=>{
  const h=harness();
  const {initialCommunity}=h.load('lib/community-posts');
  const database=h.env.DB;
  h.env.DB=undefined;
  assert.equal(await initialCommunity({tool:'unlisted'}),null);
  h.env.DB=database;
  const empty=await initialCommunity({tool:'unlisted'});
  assert.equal(empty.posts.length,0);
  assert.equal(empty.parent,null);
});

function communityRenderer({path='/community',search='',user=null}={}){
  const {load}=harness();
  const require=createRequire(import.meta.url);
  const {parse}=require('next/dist/compiled/node-html-parser');
  const hidden=()=>null;
  const components={
    '@/components/Link':'a','./Link':'a','./Provider':{useApp:()=>({user})},
    'next/navigation':{usePathname:()=>path,useSearchParams:()=>new URLSearchParams(search)},
    './Icons':require('lucide-react'),'./Modal':hidden,'./InPageJump':hidden,'./ToolUI':{ToolLogo:hidden},
    './ToolReviews':{},
  };
  function loadComponent(name){
    const source=readFileSync(new URL('../components/'+name+'.tsx',import.meta.url),'utf8');
    const {outputText}=ts.transpileModule(source,{compilerOptions:{
      module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,
    }});
    const module={exports:{}};
    runInNewContext(outputText,{module,exports:module.exports,URLSearchParams,require:id=>
      components[id]??(id.endsWith('.css')?{}:id.startsWith('@/lib/')?load(id.slice(2)):require(id))});
    return module.exports;
  }
  components['./CommunityReading']=loadComponent('CommunityReading');
  const {default:Community,PostControls}=loadComponent('Community');
  const renderPage=props=>parse(renderToStaticMarkup(createElement(Community,{
    initialData:{posts:[],parent:null},...props,
  })));
  const renderControls=props=>parse(renderToStaticMarkup(createElement(PostControls,props)));
  return {renderPage,renderControls,load};
}

test('guest post actions provide native sign-in links and signed-in members keep action buttons',()=>{
  const post={id:'comment',parent_id:'thread',title:'본인의 댓글',helpful:0};
  const {renderControls}=communityRenderer({path:'/community/thread',search:'sort=popular&reply=previous'});
  const detail=renderControls({post});
  for(const action of ['helpful','report']){
    const id='community-'+action+'-comment';
    const link=detail.querySelector('a#'+id);
    assert.equal(link.querySelector('.sr-only').textContent,'로그인 후 ');
    const url=new URL(link.getAttribute('href'),'https://example.invalid');
    assert.equal(url.pathname,'/signin-with-chatgpt');
    assert.equal(url.searchParams.get('return_to'),'/community/thread?sort=popular&reply=comment#'+id);
  }
  const member=communityRenderer({user:{name:'회원',draftOwner:'test'}}).renderControls({post});
  assert.equal(member.querySelectorAll('a').length,0);
  assert.ok(member.querySelector('button#community-helpful-comment'));
  assert.ok(member.querySelector('button#community-report-comment'));
  const feed=communityRenderer({search:'kind=discussion&reading=slack'}).renderControls({post:{...post,id:'thread',parent_id:null},compact:true});
  const link=feed.querySelector('a#community-helpful-thread');
  assert.equal(new URL(link.getAttribute('href'),'https://example.invalid').searchParams.get('return_to'),'/community?kind=discussion&reading=slack#community-helpful-thread');
  assert.equal(feed.querySelectorAll('a').length,1);
});

test('feed keeps one opening invitation and every row links to its own replies or composer',()=>{
  const {renderPage}=communityRenderer();
  const post={kind:'discussion',editorial:true,affiliation:'none',author:'AIs 편집부',body:'경험을 알려 주세요.',created_at:'2026-11-26',helpful:0,replies:0};
  const posts=[{...post,id:'first',title:'첫 번째 주제'},{...post,id:'next',title:'두 번째 주제'},
    {...post,id:'active',title:'회원의 주제',editorial:false,author:'회원',replies:3}];
  const render=items=>renderPage({initialData:{posts:items,parent:null}}).querySelectorAll('a.community-replies-link');
  const [first,next,active]=render(posts);
  assert.ok(first.hasAttribute('data-invitation'));
  assert.equal(first.getAttribute('href'),'/community/first?write=reply#community-composer');
  assert.equal(next.hasAttribute('data-invitation'),false);
  assert.equal(next.getAttribute('href'),'/community/next?write=reply#community-composer');
  assert.equal(next.querySelector('.community-reply-label .sr-only').text,'첫 ');
  assert.match(next.text,/첫 답글 쓰기.*두 번째 주제/);
  assert.match(active.text,/답글 3.*회원의 주제/);
  assert.equal(active.getAttribute('href'),'/community/active#replies');
  assert.equal(render([posts[2],posts[0]]).some(link=>link.hasAttribute('data-invitation')),false);
});

test('server-rendered community kinds link to the selected tool and order before hydration',()=>{
  const {renderPage,load}=communityRenderer();
  const kinds=['','review','question','discussion','feature'];
  const selected=renderPage({initialReading:'slack',initialKind:'question',initialSort:'popular'});
  const form=selected.querySelector('.community-reading-form');
  assert.equal(form.getAttribute('method'),'get');
  assert.equal(form.getAttribute('action'),'/community#community-external-title');
  assert.equal(form.querySelector('select[name="reading"] option[selected]').getAttribute('value'),'slack');
  assert.equal(form.querySelector('input[name="kind"]').getAttribute('value'),'question');
  assert.equal(form.querySelector('input[name="sort"]').getAttribute('value'),'popular');
  assert.ok(form.querySelector('button[type="submit"]'));
  const reading=load('lib/external-readings').readingForTool;
  const editorial={id:'topic',kind:'discussion',editorial:true,affiliation:'none',author:'AIs 편집부',title:'어떻게 쓰나요?',body:'첫 질문입니다.',created_at:'2026-11-26',helpful:0,replies:0};
  const featured=props=>renderPage({initialData:{posts:[editorial],parent:null},...props});
  const discussions=featured({initialData:{posts:[editorial,{...editorial,id:'second'}],parent:null}});
  assert.match(discussions.querySelector('.community-intro p').text,/편집부가 연 토론 2개/);
  const signatures=discussions.querySelectorAll('.community-editorial-signature');
  assert.equal(signatures.length,2);
  for(const signature of signatures){
    assert.match(signature.text,/AIs 편집부.*토론/);
    assert.equal(signature.querySelector('.sr-only'),null);
  }
  const questions=featured({initialKind:'question',initialData:{posts:[{...editorial,kind:'question'}],parent:null}});
  assert.match(questions.querySelector('#community-feed-title').text,/질문·답변/);
  const emptyQuestions=renderPage({initialKind:'question',tool:'claude',initialSort:'popular',initialReading:'slack'});
  const related=emptyQuestions.querySelector('.community-empty-actions .community-inline-action');
  assert.equal(related.text,'토론·공유 보기');
  const target=new URL(related.getAttribute('href'),'https://example.invalid');
  assert.deepEqual(Object.fromEntries(target.searchParams),{reading:'slack',tool:'claude',kind:'discussion',sort:'popular'});
  assert.equal(target.hash,'#community-feed-title');
  const panel=featured({}).querySelector('.community-feature-region');
  const disclosure=panel.querySelector('.community-reading-options');
  assert.equal(disclosure.hasAttribute('open'),false);
  assert.equal(disclosure.querySelector('summary').getAttribute('aria-controls'),'community-reading-form community-feature-summary');
  assert.equal(panel.querySelectorAll('form select option').length,43);
  assert.equal(disclosure.querySelector('.community-feature'),null);
  assert.equal(panel.querySelector('.community-feature').getAttribute('href'),reading('notebooklm').sourceUrl);
  assert.equal(featured({initialReading:'slack'}).querySelector('.community-reading-options').hasAttribute('open'),true);
  assert.equal(featured({initialReading:'unknown-id'}).querySelector('.community-reading-options').hasAttribute('open'),false);
  assert.equal(featured({initialKind:'discussion'}).querySelector('.community-reading-options'),null);
  assert.equal(selected.querySelector('.community-feature').getAttribute('href'),reading('slack').sourceUrl);
  const fixed=renderPage({tool:'claude',initialReading:'slack'});
  assert.equal(fixed.querySelector('.community-reading-form'),null);
  assert.equal(fixed.querySelector('.community-feature').getAttribute('href'),reading('claude').sourceUrl);
  assert.equal(renderPage({initialReading:'unknown-id'}).querySelector('.community-reading-form option[selected]').getAttribute('value'),'notebooklm');
  for(const props of [{},{tool:'claude',initialKind:'question',initialSort:'popular',initialReading:'slack'},{initialReading:'unknown-id'}]){
    const group=renderPage(props).querySelector('.community-kind-tabs');
    const links=group.querySelectorAll('a');
    assert.equal(links.length,kinds.length);
    assert.equal(group.querySelectorAll('[aria-current="page"]').length,1);
    for(const [index,link] of links.entries()){
      const url=new URL(link.getAttribute('href'),'https://example.invalid');
      assert.equal(url.pathname,'/community');
      assert.equal(url.searchParams.get('kind'),kinds[index]||null);
      assert.equal(url.searchParams.get('tool'),props.tool||null);
      assert.equal(url.searchParams.get('sort'),props.initialSort||null);
      assert.equal(url.searchParams.get('reading'),props.initialReading==='slack'?'slack':null);
      assert.equal(link.hasAttribute('aria-current'),kinds[index]===(props.initialKind||''));
    }
  }
});
