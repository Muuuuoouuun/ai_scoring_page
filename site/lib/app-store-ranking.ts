import snapshot from '@/data/assistant-store-ratings.json';
import { findTool } from './catalog';

import { rankByCount } from './count-ranking';

export const storeRanking = rankByCount(snapshot.items.flatMap(item => {
  const tool = findTool(item.toolId);
  return tool && item.ratingCount > 0 ? [{ ...item, name: tool.name, vendor: tool.vendor }] : [];
}), item => item.ratingCount);

export const storeCheckedAt = snapshot.checkedAt;
export const storeSourceUrl = snapshot.sourceUrl;
