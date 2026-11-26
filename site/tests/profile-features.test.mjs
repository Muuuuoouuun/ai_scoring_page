import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './api-harness.mjs';

const app = harness();
const {catalog, findTool} = app.load('lib/catalog.ts');
const {profileFeatures, featureAnchor, featureOutcome} = app.load('lib/profile-features.ts');
const {officialNotes} = app.load('lib/official-notes.ts');
const {profileReading, profileReleaseNotes, profileSourceType, profilePublications} = app.load('lib/profile-articles.ts');

test('every current profile has three different, sourced highlights with unique evidence anchors', () => {
  for (const tool of catalog) {
    const highlights = profileFeatures(tool);
    assert.equal(highlights.length, 3, tool.id);
    assert.equal(new Set(highlights).size, 3, tool.id);
    assert.equal(new Set(tool.features.map(featureAnchor)).size, tool.features.length, tool.id);
    for (const feature of highlights) {
      assert.ok(tool.features.includes(feature));
      assert.notEqual(feature.status, 'unknown');
      assert.match(feature.sourceUrl, /^https:\/\//);
      assert.notEqual(featureOutcome(tool, feature), feature.name, tool.id + ': provide a task outcome');
      assert.notEqual(featureOutcome(tool, feature), feature.description);
    }
  }
  assert.deepEqual(Array.from(profileFeatures(findTool('grok-build')), feature => feature.name), ['대화로 앱 제작', '앱 게시와 공유', '프로젝트 기억']);
});

test('each service offers an individual publication and its feature-specific reading names a real feature', () => {
  for (const tool of catalog) {
    const articles = profileReading(officialNotes(tool.id));
    assert.ok(articles.length > 0, tool.id);
    assert.equal(new Set(articles.map(article => article.sourceUrl)).size, articles.length, tool.id);
    for (const article of articles) {
      assert.notEqual(profileSourceType(article.sourceUrl), '누적 릴리스 노트');
      if (article.feature) assert.ok(tool.features.some(feature => feature.name === article.feature), tool.id + ': ' + article.feature);
    }
  }
  assert.equal(profileSourceType('https://cursor.com/changelog'), '누적 릴리스 노트');
  assert.equal(profileSourceType('https://cursor.com/changelog/cloud-agent-canvases-and-environments'), '개별 릴리스 공지');
  assert.ok(profileReading(officialNotes('figma')).some(article => article.feature === '반응형 자동 배치' && article.sourceUrl.includes('/blog/')));
});

test('a release feed keeps its newest change and does not invent publication dates', () => {
  const notes = officialNotes('chatgpt');
  const [release] = profileReleaseNotes({...notes, updates: [...notes.updates].reverse()}, findTool('chatgpt').latestUpdate.id);
  assert.equal(release.title, '채팅 탭에 GPT-6.2 순차 배포');
  assert.equal(release.publishedAt, '2026-11-23');
  const [slack] = profileReleaseNotes(officialNotes('slack'), findTool('slack').latestUpdate.id);
  assert.equal(slack.publishedAt, null);
});

test('profiles lead with their current news and every linked publication has one distinct summary', () => {
  for (const tool of catalog) {
    const articles = profilePublications(officialNotes(tool.id), tool.latestUpdate);
    assert.equal(articles[0].sourceUrl, tool.latestUpdate.sourceUrl, tool.id);
    assert.equal(new Set(articles.map(article => article.sourceUrl)).size, articles.length, tool.id);
    for (const article of articles) {
      assert.match(article.summary, /[가-힣]/, tool.id);
      assert.notEqual(article.summary, article.title, tool.id);
    }
  }
});
