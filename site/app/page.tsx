import {Suspense} from 'react';
import Link from '@/components/Link';
import HomeHero from '@/components/HomeHero';
import {DiscoveryPicks} from '@/components/DiscoveryPicks';
import {ArrowRight, ArrowUpRight, BookOpen, MessageSquare} from '@/components/Icons';
import {ToolLogo} from '@/components/ToolUI';
import UpdateMeta from '@/components/UpdateMeta';
import {guides, events, updates, eventDateRange, eventTimeZoneLabel} from '@/lib/content';
import {eventPhase,eventPhaseLabel} from '@/lib/event-phase';
import {rows} from '@/lib/db';

export const dynamic = 'force-dynamic';

const postKinds: Record<string,string> = {
  review: '사용 후기', question: '질문', feature: '기능 제안', discussion: '정보·공유',
};

async function RecentDiscussions() {
  type Discussion = {id:string;title:string;author:string;kind:string;editorial:number};
  let posts: Discussion[] = [];
  let unavailable = false;
  try {
    posts = await rows<Discussion>("SELECT id,title,author,kind,(user_id='ais:editorial') AS editorial FROM posts WHERE status='published' AND parent_id IS NULL ORDER BY created_at DESC,id DESC LIMIT 3");
  } catch {
    unavailable = true;
  }
  if (!posts.length) return <div className="paper-empty">
    <MessageSquare size={22} strokeWidth={1.4} aria-hidden="true"/>
    <h3>{unavailable ? '커뮤니티 글을 확인해 보세요.' : '첫 사용 경험을 남겨보세요.'}</h3>
    <p>{unavailable ? '지금은 최근 글을 불러오지 못했습니다.' : '어떤 도구를 어디에 써봤는지 들려주세요.'}</p>
    <Link className="paper-link" href="/community">경험 나누기 <ArrowRight size={15}/></Link>
  </div>;
  return <ul className="paper-list">{posts.map(post =>
    <li key={post.id}><Link href={'/community/'+post.id}>
      <div><small>{post.editorial ? '토론 주제' : postKinds[post.kind] || '커뮤니티'} · {post.author}</small><h3>{post.title}</h3></div>
      <ArrowUpRight size={16} aria-hidden="true"/>
    </Link></li>)}</ul>;
}

export default function Home() {
  // eslint-disable-next-line react-hooks/purity -- Event status is evaluated for this server request.
  const now=Date.now();
  const currentEvents = events.map(event=>({event,phase:eventPhase(event.startsAt,event.endsAt,now)}))
    .filter(({phase})=>phase!=='ended')
    .sort((a,b)=>a.event.startsAt.localeCompare(b.event.startsAt)).slice(0,2);
  return <main id="main" className="paper-home">
    <div className="paper-hero-band"><HomeHero/></div>
    <div className="paper-content">
    <div className="paper-columns">
      <DiscoveryPicks/>
      <section className="paper-news">
        <header className="paper-section-head"><h2>공식 업데이트</h2><Link className="paper-link" href="/news">소식 전체 <ArrowRight size={15}/></Link></header>
        <ul className="paper-news-list">{updates.slice(0,3).map(update=><li key={update.id}>
          <Link href={'/news/'+update.id}>
            <div className="paper-news-top"><ToolLogo tool={update.tool} size={22}/><span>{update.tool.name}</span></div>
            <h3>{update.title}</h3>
            <p className="paper-news-summary">{update.summary}</p>
            <UpdateMeta update={update} checkedAt={update.tool.checkedAt} compact/>
          </Link>
        </li>)}</ul>
      </section>
    </div>
    <div className="paper-columns paper-resources">
      <section>
        <header className="paper-section-head"><h2>활용 가이드</h2><Link className="paper-link" href="/guides">모두 보기 <ArrowRight size={15}/></Link></header>
        <ul className="paper-list">{guides.slice(0,3).map(guide=><li key={guide.id}>
          <Link href={'/guides/'+guide.id}><BookOpen size={20} strokeWidth={1.3} aria-hidden="true"/>
            <div><h3>{guide.title}</h3><p>{guide.summary}</p></div><ArrowUpRight size={16} aria-hidden="true"/>
          </Link>
        </li>)}</ul>
      </section>
      <section>
        <header className="paper-section-head"><h2>커뮤니티 새 글</h2><Link className="paper-link" href="/community">피드 보기 <ArrowRight size={15}/></Link></header>
        <Suspense fallback={<p className="paper-empty" role="status">최근 글을 불러오는 중입니다.</p>}><RecentDiscussions/></Suspense>
      </section>
    </div>
    {currentEvents.length>0 && <section className="paper-events">
      <header className="paper-section-head"><h2>행사 일정</h2><Link className="paper-link" href="/news?tab=events">전체 일정 <ArrowRight size={15}/></Link></header>
      <ul className="paper-list">{currentEvents.map(({event,phase})=><li key={event.id}><Link href={'/news?tab=events#'+event.id}>
        <div><h3>{event.title}</h3><p><strong>{eventPhaseLabel(phase,event.schedulePrecision)}</strong> · {eventDateRange(event)} · {eventTimeZoneLabel(event)}</p></div>
        <ArrowUpRight size={16} aria-hidden="true"/></Link></li>)}</ul>
    </section>}
    </div>
  </main>;
}
