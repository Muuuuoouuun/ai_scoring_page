import Link from '@/components/Link';
import {notFound} from 'next/navigation';
import {updates} from '@/lib/content';
import {officialNotes} from '@/lib/official-notes';
import {ToolLogo} from '@/components/ToolUI';
import SaveContent from '@/components/SaveContent';
import ToolEditorial from '@/components/ToolEditorial';
import UpdateMeta from '@/components/UpdateMeta';
import {ArrowRight, ArrowUpRight} from '@/components/Icons';
import '../news-article.css';

export default async function Page({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const update=updates.find(item=>item.id===id);
  if (!update) notFound();
  const current=update.tool.latestUpdate;
  const record=officialNotes(id)?.updates.find(item=>item.id===current.id);
  return <main className="container news-article" id="main">
    <nav className="breadcrumb" aria-label="현재 위치"><Link href="/news">소식·행사</Link><span aria-hidden="true">/</span><span>{update.tool.name}</span></nav>
    <article className="news-release-grid">
      <div className="news-release">
        <div className="news-release-brand"><ToolLogo tool={update.tool} size={40}/><strong>{update.tool.name}</strong></div>
        <h1 id={current.id} tabIndex={-1}>{update.title}</h1>
        <UpdateMeta update={current} checkedAt={update.tool.checkedAt}/>
        <p className="news-release-intro">{update.summary}</p>
        {!!record?.highlights.length && <ul className="news-highlights">{record.highlights.map(item=><li key={item}>{item}</li>)}</ul>}
      </div>
      <aside className="news-release-conditions" aria-label="업데이트 적용 범위">
        <h2>내 계정에 적용될까요?</h2>
        <dl>
          <dt>적용 대상</dt><dd>{update.audience || '공식 원문에서 적용 대상을 확인하세요.'}</dd>
          <dt>제공 조건</dt><dd>{update.rollout || '공식 원문에서 제공 일정을 확인하세요.'}
            {record?.conditionSource&&<a className="news-condition-source" href={record.conditionSource.url} target="_blank" rel="noreferrer">{record.conditionSource.label}<ArrowUpRight size={13}/></a>}
          </dd>
        </dl>
        <Link href={'/tools/'+id}>{update.tool.name} 기능·요금 <ArrowRight size={14}/></Link>
      </aside>
      <div className="actions news-release-actions">
        <a className="button primary" href={update.sourceUrl} target="_blank" rel="noreferrer">공식 원문<ArrowUpRight size={15}/></a>
        <SaveContent type="news" target={id} title={update.title}/>
      </div>
    </article>
    <section className="news-release-history" aria-label={update.tool.name+' 서비스와 업데이트 이력'}>
      <ToolEditorial tool={update.tool} skipUpdateId={current.id}/>
    </section>
  </main>;
}
