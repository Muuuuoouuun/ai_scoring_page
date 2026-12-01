import Link from '@/components/Link';
import InPageJump from '@/components/InPageJump';
import {notFound} from 'next/navigation';
import {findTool, similarTools, catalog, kindLabels, categories} from '@/lib/catalog';
import {toolGenres, genreLabels} from '@/lib/tool-genres';
import {guides, dateLabel} from '@/lib/content';
import {featureAnchor, featureOutcome, profileFeatures} from '@/lib/profile-features';
import {readingForTool, readingLabel} from '@/lib/external-readings';
import {ReadingCard} from '@/components/CommunityReading';
import {ToolLogo, ToolCard, SaveTool, CompareButton} from '@/components/ToolUI';
import {ArrowRight, ArrowUpRight, ChevronDown} from '@/components/Icons';
import ServiceBrief from '@/components/ServiceBrief';
import ToolReviews from '@/components/ToolReviews';
import ToolFeatures from '@/components/ToolFeatures';
import ProfileSectionNav from '@/components/ProfileSectionNav';
import {ProfilePrice, ProfilePriceDetails} from '@/components/ProfilePrice';
import ToolEditorial from '@/components/ToolEditorial';
import '@/app/service-brief.css';
import './profile.css';

export async function generateMetadata({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  const tool = findTool(id);
  return {title: tool ? tool.name + ' 기능·평가·업데이트' : '도구를 찾을 수 없습니다', description: tool?.summary};
}

export default async function Page({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  const tool = findTool(id);
  if (!tool) notFound();
  const highlights = profileFeatures(tool);
  const relevant = guides.filter(guide => guide.toolIds.includes(tool.id));
  const related = similarTools(tool, catalog).slice(0, 2);
  const externalReading = readingForTool(id);
  return <main id="main" className="container page tool-profile">
    <div className="profile-masthead">
      <nav className="breadcrumb" aria-label="현재 위치">
        <Link href="/explore">도구 탐색</Link><span aria-hidden="true">/</span>
        <Link href={'/explore?category=' + tool.category}>{categories[tool.category]}</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{tool.name}</span>
      </nav>
      <header className="profile-hero">
        <ToolLogo tool={tool} size={116} priority/>
        <div className="profile-intro">
          <p className="profile-byline">{tool.vendor} <span aria-hidden="true">·</span> {kindLabels[tool.kind]}</p>
          <h1>{tool.name}</h1><p className="profile-description">{tool.summary}</p>
          <ProfilePrice tool={tool}/>
        </div>
        <div className="profile-actions">
          <a className="button primary" href={tool.homepage} target="_blank" rel="noreferrer">공식 사이트<ArrowUpRight size={15} aria-hidden="true"/></a>
          <CompareButton tool={tool}/><SaveTool tool={tool}/>
        </div>
      </header>
      <section className="profile-highlights" id="overview" aria-labelledby="key-features-heading">
        <div className="profile-section-heading"><h2 id="key-features-heading">핵심 기능</h2><a className="profile-all" href="#features">전체 {tool.features.length}개 <ChevronDown size={13} aria-hidden="true"/></a></div>
        <ul>{highlights.map(feature => <li key={feature.name}><InPageJump href={`#${encodeURIComponent(featureAnchor(feature))}`}>
          <strong>{featureOutcome(tool, feature)}</strong><ArrowRight size={16} aria-hidden="true"/>
        </InPageJump></li>)}</ul>
      </section>
    </div>
    <ProfileSectionNav hasExternalReading={Boolean(externalReading)}/>
    <div className="profile-body">
      <div className="profile-reading">
        <section className="profile-section" id="feature-details"><h2 id="features">기능별 이용 조건</h2><ToolFeatures toolId={id} features={tool.features} highlights={highlights}/></section>
        <section className="profile-section" id="official">
          <div className="profile-section-heading"><h2>공식 글·소식</h2><Link className="profile-all" href={'/news/' + id}>소식 모아보기 <ArrowRight size={14} aria-hidden="true"/></Link></div>
          <ToolEditorial tool={tool} mode="profile"/>
        </section>
        <section className="profile-section" id="pricing"><h2>가격과 이용 조건</h2><ProfilePriceDetails tool={tool}/></section>
        {tool.limitations.length > 0 && <section className="profile-section profile-limitations"><h2>선택 전에 확인하세요</h2><ul>{tool.limitations.map(item => <li key={item}>{item}</li>)}</ul></section>}
        {relevant.length > 0 && <section className="profile-section"><h2>이 도구로 시작하기</h2>{relevant.map(guide => <Link className="guide-row" key={guide.id} href={'/guides/' + guide.id}><div><h3>{guide.title}</h3><p>{guide.summary}</p></div><ArrowRight size={18}/></Link>)}</section>}
      </div>
      <aside className="profile-about"><h2>서비스 정보</h2><p>{tool.description}</p>
        <nav className="profile-genres" aria-label="이 도구의 장르">{toolGenres(tool).map(genre => <Link key={genre} href={'/explore?genre=' + genre}>{genreLabels[genre]}</Link>)}</nav>
        <ServiceBrief tool={tool}/><p className="metadata">제공사 {tool.vendor} · 기본 정보 확인 {dateLabel(tool.checkedAt)}</p>
        <Link className="text-link" href={'/community?write=feature&tool=' + id}>기능 정보 제안 <ArrowRight size={14}/></Link>
      </aside>
    </div>
    <ToolReviews tool={tool} externalReadingLabel={externalReading && readingLabel(externalReading)}/>
    {externalReading && <aside className="profile-section profile-external-reading" aria-labelledby="profile-external-title">
      <h2 id="profile-external-title" tabIndex={-1}>{readingLabel(externalReading)}</h2>
      <ReadingCard reading={externalReading}/>
    </aside>}
    <section className="profile-section" id="related"><div className="section-heading"><h2>함께 비교할 도구</h2><Link className="text-link" href={'/recommend?similar=' + id}>추천 근거 <ArrowRight size={14}/></Link></div>
      {related.length ? <div className="grid-2">{related.map(({tool: other, matches}) => <div key={other.id}><ToolCard tool={other}/><p className="related-reason">공통 기능 {matches.length}개 · {matches.slice(0,2).map(match => match.label).join(' · ')}</p><Link className="text-link" href={'/compare?ids=' + id + ',' + other.id}>{tool.name}와 비교 <ArrowRight size={14}/></Link></div>)}</div> : <p className="note">아직 공통 기능의 근거가 충분한 도구가 없습니다.</p>}
    </section>
  </main>;
}
