import type {Feature} from '@/lib/catalog';
import {featureAnchor} from '@/lib/profile-features';
import {officialNotes} from '@/lib/official-notes';
import {profileReading, profileSourceType} from '@/lib/profile-articles';
import {dateLabel} from '@/lib/content';
import {ArrowUpRight} from './Icons';

const statuses = {supported: '지원', conditional: '조건부 지원', unknown: '확인 필요'};

type Reading = ReturnType<typeof profileReading>;

function FeatureList({items, reading, introductory = false}: {items: Feature[]; reading: Reading; introductory?: boolean}) {
  return <ul className="profile-feature-list">{items.map(feature =>
    <li id={featureAnchor(feature)} key={feature.name}>
      <div className="profile-feature-name">
        <h3>{feature.name}</h3>
        <span>{statuses[feature.status]}</span>
      </div>
      <div className="profile-feature-facts">
        {(!introductory || !feature.condition) && <p>{feature.description}</p>}
        {feature.condition && <p className={introductory ? undefined : 'profile-condition'}>{feature.condition}</p>}
        <div className="profile-source-line">
          <a href={feature.sourceUrl} target="_blank" rel="noreferrer" aria-label={feature.name + ' 공식 근거'}>
            {reading.some(article => article.sourceUrl === feature.sourceUrl) ? profileSourceType(feature.sourceUrl) : '공식 근거'} <ArrowUpRight size={13} aria-hidden="true"/>
          </a>
          {feature.checkedAt && <span>확인 <time dateTime={feature.checkedAt}>{dateLabel(feature.checkedAt)}</time></span>}
        </div>
        {reading.filter(article => article.feature === feature.name && article.sourceUrl !== feature.sourceUrl).map(article =>
          <a className="profile-related-article" href={article.sourceUrl} target="_blank" rel="noreferrer" key={article.sourceUrl}>
            {article.title} <ArrowUpRight size={13} aria-hidden="true"/>
          </a>
        )}
      </div>
    </li>
  )}</ul>;
}

export default function ToolFeatures({features, highlights = [], toolId}: {features: Feature[]; highlights?: Feature[]; toolId: string}) {
  const notes = officialNotes(toolId);
  const reading = notes ? profileReading(notes) : [];
  const primary = highlights.length ? highlights : features.slice(0, 3);
  const remainder = features.filter(feature => !primary.some(item => item.name === feature.name));
  return <><FeatureList items={primary} reading={reading} introductory/>
    {remainder.length > 0 && <details className="profile-more-features">
      <summary>기능 {remainder.length}개 더 보기</summary>
      <FeatureList items={remainder} reading={reading}/>
    </details>}
  </>;
}
