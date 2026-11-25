import assert from 'node:assert/strict';
import test from 'node:test';
import { rankByCount } from '../lib/count-ranking.ts';
import { modelRankings, modelScore } from '../lib/model-rankings.ts';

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
