import extraArticles from '@/data/profile-articles.json';
import type {OfficialNotes, OfficialUpdate} from './official-notes';

type Article = {title: string; summary: string; sourceUrl: string; publishedAt: string | null; checkedAt?: string; feature?: string; workflowExample?: boolean};
const additional: Record<string, Article> = extraArticles;

export function workflowExample(toolId: string, feature: string) {
  const article = additional[toolId];
  if (article?.workflowExample && article.feature === feature) {
    return {summary: article.summary, sourceUrl: article.sourceUrl};
  }
}

// These publications discuss a specific feature despite using a different URL from its reference documentation.
const updateFeatures: Record<string, string> = {
  'zapier-2026-12-01': 'Next Gen Zaps',
  'notebooklm-2026-11-16-interactive-sites': '자료 기반 대시보드',
  'claude-2026-10-08-creative-tools': 'Design·Slides·Docs 템플릿',
  'cursor-2026-10-16-cloud-canvases': '클라우드 에이전트 Canvas',
  'make-2026-10-09': 'Make AI Agents',
  'elevenlabs-2026-09-28-v4': '텍스트 음성 변환',
  'deepseek-v4-1-flash-2026-09-10': '시각 입력',
  'microsoft-teams-2026-10-01': '회의 기록 통합',
};

export function profileSourceType(href: string) {
  const {hostname, pathname} = new URL(href);
  const path = pathname.toLowerCase().replace(/\/$/, '');
  if (/(?:\/changelog|\/release-notes|\/updates|\/whats-new-page|\/whats-new\.html|[\w-]+-release-notes|slack-updates-and-changes\.?)$/.test(path)) return '누적 릴리스 노트';
  if (/\/(?:changelog|releases)\/.+/.test(path)) return '개별 릴리스 공지';
  if (/\/blogs?\/|github\.blog|blog\.|\.blog$/.test(hostname + path)) return '공식 블로그 글';
  if (/^(?:help|support|docs)\./.test(hostname)) return '공식 문서';
  return '공식 발표';
}

export function profileReading(notes: OfficialNotes) {
  const extra = additional[notes.toolId];
  const items: Article[] = notes.updates.map(update => ({...update, feature: updateFeatures[update.id]}));
  if (extra && !items.some(article => article.sourceUrl === extra.sourceUrl)) {
    items.push({...extra, checkedAt: extra.checkedAt ?? '2026-11-26'});
  }
  return items.filter(article => profileSourceType(article.sourceUrl) !== '누적 릴리스 노트');
}

export function profileReleaseNotes(notes: OfficialNotes, currentId?: string) {
  const latest = new Map<string, OfficialUpdate>();
  for (const update of notes.updates) {
    if (profileSourceType(update.sourceUrl) !== '누적 릴리스 노트') continue;
    const previous = latest.get(update.sourceUrl);
    const newer = previous?.publishedAt && update.publishedAt && update.publishedAt > previous.publishedAt;
    if (!previous || update.id === currentId || (previous.id !== currentId && newer)) latest.set(update.sourceUrl, update);
  }
  return [...latest.values()];
}

export function profilePublications(notes: OfficialNotes, current: {id?: string; sourceUrl: string}) {
  const entries = [...profileReading(notes), ...profileReleaseNotes(notes, current.id)];
  return entries.sort((a, b) =>
    Number(b.sourceUrl === current.sourceUrl) - Number(a.sourceUrl === current.sourceUrl) ||
    (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')
  );
}
