import type {Tool} from '@/lib/catalog';
import {dateLabel} from '@/lib/content';

type Props = {
  update: Tool['latestUpdate'];
  checkedAt: string;
  compact?: boolean;
  sourcePublisher?: string;
};

export default function UpdateMeta({update, checkedAt, compact=false, sourcePublisher}: Props) {
  const verified = update.checkedAt || checkedAt;
  const linkedSource = !compact && sourcePublisher && update.sourceUrl;
  return <div className={'update-meta' + (compact ? ' compact' : '')}>
    {linkedSource && <a className="news-publisher-source" href={update.sourceUrl} target="_blank" rel="noreferrer"
      aria-label={sourcePublisher+' 공식 원문 · '+update.title+' (새 창)'}>
      {sourcePublisher} <span>공식 원문 <span aria-hidden="true">↗</span></span>
    </a>}
    <span className="metadata">
      <span>{!compact && !linkedSource && '공식 출처 · '}
        {update.publishedAt ? <>게시 <time dateTime={update.publishedAt}>{dateLabel(update.publishedAt)}</time></> : dateLabel(null)}
      </span><span className="update-date-separator"> · </span><span>확인 <time dateTime={verified}>{dateLabel(verified)}</time></span>
    </span>
    {update.statusLabel && <span className="badge gray update-state" title={update.rollout}>{update.statusLabel}</span>}
  </div>;
}
