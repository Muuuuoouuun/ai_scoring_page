'use client';
import {useState} from 'react';
import Link from './Link';
import {useApp} from './Provider';
import {ArrowRight} from './Icons';
import {ToolLogo, CompareButton} from './ToolUI';
import {catalog} from '@/lib/catalog';
import {discoveryTopics, featureForTopic, topicHref, toolsForTopic, type DiscoveryTopic} from '@/lib/discovery-preferences';
import {featureAnchor} from '@/lib/profile-features';
import {PreferredGenres} from './PreferredGenres';

export function DiscoveryPicks() {
  const {topics} = useApp();
  const [selected, setSelected] = useState<DiscoveryTopic | null>(null);
  const active = selected && topics.includes(selected) ? selected : topics[0];
  const matches = toolsForTopic(catalog, active);
  const displayed = matches.slice(0, 4);
  return <section className="paper-directory" aria-labelledby="directory-title">
    <header className="paper-section-head">
      <h2 id="directory-title">관심 분야의 도구</h2>
      <Link className="paper-link" href={topicHref(active)}>전체 보기 <ArrowRight size={15}/></Link>
    </header>
    <div className="paper-filter-line">
      <div className="paper-filter" role="group" aria-label="홈 관심 장르">
        {topics.map(topic => <button type="button" key={topic} aria-pressed={active===topic}
          onClick={() => setSelected(topic)}>{discoveryTopics[topic]}</button>)}
      </div>
      <PreferredGenres inline/>
    </div>
    <p className="sr-only" role="status">{discoveryTopics[active]} 도구 {matches.length}개 중 {displayed.length}개 표시</p>
    <ul className="paper-tools">
      {displayed.map(tool => {
        const href = '/tools/' + tool.id;
        const feature = featureForTopic(tool, active);
        return <li key={tool.id}>
          <Link className="paper-tool" href={href}><ToolLogo tool={tool} size={45}/><h3>{tool.name}</h3></Link>
          {feature ? <Link className="paper-tool-feature" href={href+'#'+encodeURIComponent(featureAnchor(feature))}>
            <strong>{feature.name}</strong> {feature.description}
          </Link> : <p className="paper-tool-summary">{tool.summary}</p>}
          <CompareButton compact tool={tool}/>
        </li>;
      })}
    </ul>
  </section>;
}
