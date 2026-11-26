import assert from 'node:assert/strict';
import test from 'node:test';
import { rankByCount } from '../lib/count-ranking.ts';
import { measureLeaders, modelRankings, modelScore, rankingOriginForService } from '../lib/model-rankings.ts';

test('a comparison remembers the selected ranking row and recommends each other service at its first ranked model',()=>{
  const source=rankingOriginForService('overall','gemini-4-carbon-high','gemini');
  assert.equal(source.href,'/ranking?view=overall#model-gemini-4-carbon-high');
  assert.equal(source.label,'지능 지수 4위 · Gemini 4 Carbon');
  assert.deepEqual(source.peers.map(p=>p.serviceId),['claude','chatgpt']);
  for(const [view,model,tool] of [['overall','gemini-4-carbon-high','chatgpt'],['coding','removed','gemini'],['toString','anything','gemini']]){
    assert.equal(rankingOriginForService(view,model,tool),null);
  }
});

test('equal participation counts share a rank and the next rank skips the tie', () => {
  const counts = [8, 10, 0, 10];
  const ranking = rankByCount(counts, value => value);
  assert.deepEqual(ranking.map(({item, rank, tied}) => [item, rank, tied]), [
    [10, 1, true], [10, 1, true], [8, 3, false], [0, 4, false],
  ]);
  assert.deepEqual(counts, [8, 10, 0, 10]);
});

test('Moket and AIB retain their distinct scales, column values and display precision', () => {
  const benchmark = modelRankings.overall;
  assert.equal(benchmark.results[0].score, 100);
  const bestIndex = benchmark.results[0].measures[0];
  for (const result of benchmark.results) {
    assert.equal(result.score, Math.round(result.measures[0] / bestIndex * 100));
    assert.equal(result.measures.length, benchmark.measures.length);
    assert.equal(modelScore(result.score, 'overall'), String(result.score));
  }
  for (const metric of ['coding', 'writing']) {
    const snapshot = modelRankings[metric];
    assert.match(snapshot.sourceUrl, /aib\.vote/);
    for (const result of snapshot.results) {
      assert.equal(result.measures.length, snapshot.measures.length);
      assert.equal(modelScore(result.score, metric), result.score.toFixed(1));
    }
  }
});

test('preference highlights preserve the published ranking and handle missing or equal measurements', () => {
  const rows = [0, 12, 8].map((preference, index) => ({
    ...modelRankings.overall.results[0], id: String(index), measures: [null, preference],
  }));
  assert.deepEqual(measureLeaders(rows, 1).map(({model, value}) => [model.id, value]), [['1', 12]]);
  const tied = rows.map((model, index) => ({...model, measures: [null, index === 1 ? null : 0]}));
  assert.deepEqual(measureLeaders(tied, 1).map(({model}) => model.id), ['0', '2']);
  assert.deepEqual(measureLeaders(tied.slice(0, 2), 1), []);
  assert.deepEqual(measureLeaders(tied, 0), []);
  assert.deepEqual(rows.map(model => model.id), ['0', '1', '2']);
});
