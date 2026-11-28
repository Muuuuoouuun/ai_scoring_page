import type {Tool} from './catalog';
import {featuresForGenre,toolGenres} from './tool-genres';
import {profileFeatures} from './profile-features';

export const discoveryTopics = {
  ai: 'AI', image: '디자인·이미지', collaboration: '협업', development: '개발',
  productivity: '생산성', research: '리서치', writing: '문서·글쓰기',
  'project-management': '프로젝트 관리', video: '영상', audio: '음성·음악', automation: '자동화',
};
export type DiscoveryTopic = keyof typeof discoveryTopics;
export const defaultTopics: DiscoveryTopic[] = ['ai', 'image', 'collaboration', 'development'];
export const discoveryStorageKey = 'ais-discovery-topics-v1';
export function normalizeTopics(value: unknown): DiscoveryTopic[] {
  if (!Array.isArray(value)) return [...defaultTopics];
  const valid = [...new Set(value.filter((v): v is DiscoveryTopic => typeof v === 'string' && Object.hasOwn(discoveryTopics, v)))].slice(0, 6);
  return valid.length ? valid : [...defaultTopics];
}
export function topicHref(topic: DiscoveryTopic) {
  return topic === 'ai' ? '/explore?kind=ai-app' : '/explore?genre=' + topic;
}
export function toolsForTopic(tools: Tool[], topic: DiscoveryTopic): Tool[] {
  return tools.filter(tool => topic === 'ai' ? tool.kind === 'ai-app' : toolGenres(tool).includes(topic))
    .sort((a,b) => Number(b.category === topic) - Number(a.category === topic));
}
// Some catalog primary genres are broader than the cross-product capability taxonomy.
const primaryGenreFeatures: Partial<Record<string, string>> = {
  chatgpt: '파일·데이터 분석', gemini: '대화·문서 분석', notebooklm: '소스 기반 대화',
  'grok-team-bots': '공유 봇', 'gemini-3-8-flash': '구조화된 출력·함수 호출',
};
export function featureForTopic(tool: Tool, topic: DiscoveryTopic) {
  const highlights = profileFeatures(tool);
  if (topic === 'ai') return tool.kind === 'ai-app' ? highlights[0] : undefined;
  const matches = featuresForGenre(tool, topic);
  const selected = highlights.find(feature => matches.includes(feature)) ?? matches[0];
  if (selected || tool.category !== topic) return selected;
  return tool.features.find(feature => feature.name === primaryGenreFeatures[tool.id] && feature.status !== 'unknown' && feature.sourceUrl);
}
