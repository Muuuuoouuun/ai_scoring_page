import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';

const cases = [
  {
    tool:'gemini', issue:'gemini-2026-12-08-nano-banana-3', previous:'gemini-2026-11-19-mac-computer-use',
    feature:'이미지 생성', source:'https://blog.google/innovation-and-ai/products/gemini-app/nano-banana-3-gemini-app/',
    conditions:[/18세/,/4장/,/Pro·Ultra.*10장/],
  },
  {
    tool:'notebooklm', issue:'notebooklm-2026-12-09-workspace-usage-reports', previous:'notebooklm-2026-11-16-interactive-sites',
    feature:'노트북 사용 보고서', source:'https://workspaceupdates.googleblog.com/2026/12/view-gemini-notebook-usage-metrics-in-the-Gemini-reports-dashboard-in-the-Admin-console.html',
    conditions:[/보고서.*권한/,/Workspace 관리자/],
  },
  {
    tool:'zapier', issue:'zapier-2026-12-08-forms-shutdown', previous:'zapier-2026-12-01',
    feature:'Tables·Forms', source:'https://help.zapier.com/hc/en-us/articles/50639824478733-Zapier-Forms-is-shutting-down-export-your-data-and-keep-your-Zaps-running',
    conditions:[/2027년 3월 15일/,/생성자·편집자/,/Tables.*유지/],
  },
  {
    tool:'vercel', issue:'vercel-2026-12-08-toolbar-custom-commands', previous:'vercel-2026-11-30-sandbox-session-webhooks',
    feature:'팀 전용 툴바 명령', source:'https://vercel.com/changelog/vercel-toolbar-now-supports-custom-commands',
    conditions:[/@vercel\/toolbar/,/외부 협업자·방문자.*보이지/],
  },
];

for (const c of cases) {
  test(c.tool+' exposes sourced December changes and preserves the preceding saved article',async()=>{
    const {load}=harness();
    const tool=load('lib/catalog').findTool(c.tool);
    const {officialNotes,savedNewsTarget}=load('lib/official-notes');
    const notes=officialNotes(c.tool);
    const publications=load('lib/profile-articles').profilePublications(notes,tool.latestUpdate);
    const issue=publications.find(item=>item.id===c.issue);
    const previous=notes.updates.find(item=>item.id===c.previous);
    assert.ok(previous&&issue);
    assert.equal(issue.sourceUrl,c.source);
    assert.equal(issue.publishedAt,c.issue.match(/2026-12-\d\d/)[0]);
    assert.equal(issue.checkedAt,'2026-12-10');
    assert.ok(previous.checkedAt<issue.checkedAt);
    assert.equal(savedNewsTarget(c.tool,previous.title),c.tool+'#'+previous.id);
    assert.equal(savedNewsTarget(c.tool,issue.title),c.tool+'#'+issue.id);
    const feature=tool.features.find(f=>f.name===c.feature);
    for(const condition of c.conditions) assert.match(feature.condition,condition);
    assert.equal(feature.checkedAt,'2026-12-10');
    assert.ok(tool.sourceUrls.includes(feature.sourceUrl));
    assert.ok(notes.sources.some(s=>s.url===c.source));
    if(c.tool==='zapier') assert.match(issue.rollout,/4월 15일.*삭제/);
    const {searchPublicContent}=load('lib/public-content-search');
    for(const article of [issue,previous]){
      const search=await searchPublicContent(article.title,'news');
      const hits=search.results.filter(result=>result.title===article.title);
      assert.equal(hits.length,1,article.title);
      assert.equal(hits[0].href,'/news/'+c.tool+(article.id===tool.latestUpdate.id?'':'#'+article.id));
    }
  });
}
