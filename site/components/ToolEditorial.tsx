import type {Tool} from '@/lib/catalog';
import {officialNotes} from '@/lib/official-notes';
import {profileReading, profileReleaseNotes, profileSourceType} from '@/lib/profile-articles';
import {dateLabel} from '@/lib/content';
import {ArrowUpRight, ChevronDown} from './Icons';

function UpdateTitle({title}:{title:string}){
 const words=title.split(' ');
 const last=words.pop();
 return <>{words.length>0&&words.join(' ')+' '}<span className="update-title-ending">{last}<ArrowUpRight size={14} aria-hidden="true"/></span></>;
}

export default function ToolEditorial({tool,skipUpdateId,mode}:{tool:Tool;skipUpdateId?:string;mode?:'profile'}){
 const notes=officialNotes(tool.id);
 if(!notes)return <p className="note">공식 블로그·공지 요약을 준비하고 있습니다. <a href={tool.latestUpdate.sourceUrl} target="_blank" rel="noreferrer">공식 원문 확인</a></p>;
 if(mode==='profile') {
  const articles=profileReading(notes);
  const feeds=profileReleaseNotes(notes,tool.latestUpdate.id);
  const feedFirst=feeds.some(feed=>feed.sourceUrl===tool.latestUpdate.sourceUrl);
  const releases=feeds.length>0&&<div className="profile-feeds">{feeds.map(feed=><details key={feed.sourceUrl} className="profile-release-note">
   <summary>
    <span className="profile-article-meta"><span>누적 릴리스 노트</span>
     {feed.publishedAt?<span>게시 <time dateTime={feed.publishedAt}>{dateLabel(feed.publishedAt)}</time></span>:<span>게시일 미확인</span>}</span>
    <strong>{feed.title}</strong><ChevronDown size={15} aria-hidden="true"/>
   </summary>
   <p>{feed.summary}</p><a href={feed.sourceUrl} target="_blank" rel="noreferrer">{tool.name} 릴리스 노트 원문 <ArrowUpRight size={13} aria-hidden="true"/></a>
  </details>)}</div>;
  return <div className="profile-publications">
   {feedFirst&&releases}
   {articles.length>0&&<ul>{articles.map(article=><li key={article.sourceUrl}>
    <div className="profile-article-meta"><span>{profileSourceType(article.sourceUrl)}</span>
     {article.publishedAt?<span>게시 <time dateTime={article.publishedAt}>{dateLabel(article.publishedAt)}</time></span>:<><span>게시일 미확인</span>{article.checkedAt&&<span>확인 <time dateTime={article.checkedAt}>{dateLabel(article.checkedAt)}</time></span>}</>}</div>
    <a href={article.sourceUrl} target="_blank" rel="noreferrer"><UpdateTitle title={article.title}/></a>
   </li>)}</ul>}
   {!feedFirst&&releases}
  </div>;
 }
 const history=notes.updates.filter(update=>update.id!==skipUpdateId);
 const context=<>
  <div className="digest-intro"><span className="eyebrow">서비스 개요</span><p>{notes.overview}</p><span className="metadata">공식 문서 요약 · 확인 {dateLabel(notes.checkedAt)}{notes.verification==='partial'?' · 일부 최신 소식 확인 제한':''}</span></div>
  <div className="digest-features"><h3>기능 한눈에</h3><ul>{notes.features.slice(0,3).map(f=><li key={f.name}><strong>{f.name}</strong><p>{f.description}</p>{f.condition&&<span className="metadata">{f.condition}</span>}</li>)}</ul></div>
 </>;
 return <div className="official-digest">
  {skipUpdateId ? <details className="news-service-context"><summary>서비스 개요와 주요 기능</summary>{context}</details> : context}
  {history.length>0&&<div className="update-history">
   <h3>{skipUpdateId?'이전 업데이트':'확인한 업데이트'}</h3>
   {history.map(update=><article key={update.id} className="update-entry">
    <div className="update-date">
     <span>{update.publishedAt?<>게시 <time dateTime={update.publishedAt}>{dateLabel(update.publishedAt)}</time></>:'게시일 미확인'}</span>
     {update.checkedAt&&<span className="metadata">확인 <time dateTime={update.checkedAt}>{dateLabel(update.checkedAt)}</time></span>}
     {!update.publishedAt&&<span className="metadata">원문에 정확한 날짜 없음</span>}
    </div>
    <div><h4><a href={update.sourceUrl} target="_blank" rel="noreferrer"><UpdateTitle title={update.title}/></a></h4><p>{update.summary}</p>
     {update.highlights.length>0&&<ul className="update-highlights">{update.highlights.map(item=><li key={item}>{item}</li>)}</ul>}
     <details className="update-conditions"><summary>적용 대상·제공 조건</summary><p>{update.audience}</p><p>{update.rollout}</p></details>
    </div>
   </article>)}
  </div>}
  <div className="digest-sources"><span>공식 채널</span>{notes.sources.map(source=><a key={source.url} className="text-link" href={source.url} target="_blank" rel="noreferrer">{source.label}<ArrowUpRight size={14}/></a>)}</div>
  {notes.notes.length>0&&<details className="digest-notes"><summary>확인 범위와 참고 사항</summary><ul>{notes.notes.map(note=><li key={note}>{note}</li>)}</ul></details>}
 </div>;
}
