import snapshot from '@/data/assistant-store-ratings.json';
import { findTool } from './catalog';

import { rankByCount } from './count-ranking';

export type StoreView = 'apps' | 'ratings';

const ratedApps = snapshot.items.flatMap(item => {
  const tool = findTool(item.toolId);
  return tool && item.ratingCount > 0 ? [{ ...item, name: tool.name, vendor: tool.vendor }] : [];
});

export const storeRanking = rankByCount(ratedApps, item => item.ratingCount);
export const storeRankings = {
  apps: storeRanking,
  // Give apps the same rank when their displayed two-decimal averages match.
  ratings: rankByCount(ratedApps, item => Number(item.averageRating.toFixed(2))),
};

export const storeCheckedAt = snapshot.checkedAt;
export const storeSourceUrl = snapshot.sourceUrl;
