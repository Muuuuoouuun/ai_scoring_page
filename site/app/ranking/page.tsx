import type { Metadata } from 'next';
import Ranking from '@/components/Ranking';
import LandingPodium from '@/components/LandingPodium';
import Link from '@/components/Link';
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight } from '@/components/Icons';
import { findTool } from '@/lib/catalog';
import { getToolPricing } from '@/lib/tool-pricing';
import { storeCheckedAt, storeRanking, storeSourceUrl } from '@/lib/app-store-ranking';
import { measureLeaders, modelFamilies, modelRankings, modelScore, rankingVerifiedAt, type ModelMetric } from '@/lib/model-rankings';
import './ranking.css';

export const metadata: Metadata = { title: 'AI 모델 랭킹' };

type View = ModelMetric | 'apps' | 'community';
const views: {id: View; label: string}[] = [
  { id: 'overall', label: '지능 지수' }, { id: 'coding', label: '코딩' },
  { id: 'writing', label: '글쓰기·대화' }, { id: 'apps', label: '앱 평가 수' },
  { id: 'community', label: '후기 참여' }
];

function ModelRanking({ metric }: { metric: ModelMetric }) {
  const snapshot = modelRankings[metric];
  const arenaIndex = metric === 'overall' ? 1 : 0;
  const arena = snapshot.measures[arenaIndex];
  const preferenceLeaders = metric === 'overall' ? measureLeaders(snapshot.results, arenaIndex) : [];
  const preferenceLabel = preferenceLeaders.length > 1 ? '선호도 공동 최고' : '선호도 최고';
  const leadingScore = snapshot.results[0].score;
  const leader = snapshot.results[0];
  const access = getToolPricing(modelFamilies[leader.family].serviceId)?.modelAccess;
  const serviceIds = [...new Set(snapshot.results.map(model => modelFamilies[model.family].serviceId))];
  const services = serviceIds.flatMap(id => findTool(id) ?? []).slice(0, 3);
  return (
    <>
      <div className="rank-brief">
        <div className="rank-comparison">
          <div className="rank-table-title" id="rank-table">
            <h2>상위 {snapshot.results.length}개 모델 비교</h2>
            <a href={snapshot.sourceUrl} className="rank-scale">{snapshot.source} 전체 순위 <ArrowUpRight size={13} aria-hidden="true"/></a>
          </div>
          <p className="rank-context">
            <span className="rank-context-line">{metric === 'overall'
              ? '지능 평가에서 가장 높은 점수를 100점으로 환산합니다.'
              : '모델 평균이 100인 지수로, 100점을 넘을 수 있습니다.'}</span>{' '}
            {metric === 'overall' ? preferenceLeaders.length > 0 && <span className="rank-context-line rank-preference-summary">
              이 {snapshot.results.length}개 모델 중 {preferenceLeaders.map(({model}, index) => <span key={model.id}>{index > 0 && ', '}<a href={'#model-'+model.id}>{model.name}</a></span>)}의 답변 선호도가{' '}
              <span className="rank-preference-points">{preferenceLeaders[0].value.toLocaleString('ko-KR')}점으로</span>{' '}
              {preferenceLeaders.length > 1 ? '공동 1위입니다.' : '가장 높습니다.'}
            </span> : <span className="rank-context-line">
              1위 {modelScore(leadingScore, metric)}점은 평균보다 {(leadingScore - 100).toFixed(1)}점 높습니다.
            </span>}{' '}
            <span className="rank-context-links"><a href="#rank-method">산정 기준</a> <time dateTime={snapshot.date}>{snapshot.date.replaceAll('-', '. ')} 기준</time></span>
          </p>
          <div className="rank-table-scroll" role="region" aria-label="모델별 지표 비교표" tabIndex={0}>
            <table className="rank-table rank-model-table" data-metric={metric}>
              <thead>
                <tr>
                  <th scope="col">순위</th><th scope="col">모델</th>
                  <th scope="col" aria-sort="descending">
                    <a href={snapshot.methodologyUrl}>
                      <span className="rank-label-wide">{snapshot.scoreLabel}</span><span className="rank-label-narrow">{metric === 'overall' ? '환산' : '지수'}</span><span className="rank-order-marker" aria-hidden="true">↓</span>
                      <span className="sr-only"> 산정 방법</span>
                    </a>
                  </th>
                  {snapshot.measures.map((measure, index) => (
                    <th scope="col" key={measure.label} className={index === arenaIndex ? 'rank-arena-column' : undefined}>
                      <a href={measure.sourceUrl}>
                        <span className="rank-label-wide">{measure.label}</span><span className="rank-label-narrow">{measure.compactLabel}</span>
                        {metric === 'overall' && index === 0 && <small className="rank-setting-label">추론 강도</small>}
                        {index === arenaIndex && <small className="rank-setting-label">Arena</small>}
                        <span className="sr-only"> · {measure.source} 원문</span>
                      </a>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>{snapshot.results.map((model, index) => {
                const family=modelFamilies[model.family];
                const service=findTool(family.serviceId);
                const lastWordStart = model.name.lastIndexOf(' ') + 1;
                const isPreferenceLeader = preferenceLeaders.some(leader => leader.model.id === model.id);
                const measureValues = model.measures.map((value, i) =>
                  value?.toLocaleString('ko-KR', metric === 'overall' && i === 0
                    ? { minimumFractionDigits: 1, maximumFractionDigits: 1 } : undefined) ?? '—'
                );
                return (
                <tr id={'model-' + model.id} key={model.id} tabIndex={-1}>
                  <td className="rank-number-cell">{String(index + 1).padStart(2, '0')}</td>
                  <th scope="row"><div className="rank-tool rank-model-identity">
                    <img src={family.mark} alt={family.vendor} width="38" height="38"/>
                    <a className="rank-model-name" href={'https://www.aib.vote/models/' + model.id} aria-label={model.name+' 측정 원문'}>
                      <strong>{model.name.slice(0, lastWordStart)}<span className="rank-name-end">{model.name.slice(lastWordStart)} <ArrowUpRight size={11} aria-hidden="true"/></span></strong>
                    </a>
                    {service&&<span className="rank-service-actions">
                      <Link className="rank-model-service" href={'/tools/'+service.id} aria-label={service.name+' 서비스 상세'}>
                        {service.name}<span className="rank-service-word"> 서비스</span><ChevronRight size={12} aria-hidden="true"/>
                      </Link>
                      <Link className="rank-peer-link" href={'/compare?ids='+service.id+'&ranking='+metric+'&model='+model.id} aria-label={service.name+'의 비교 상대 고르기'}>비교<span className="rank-peer-verb">하기</span></Link>
                    </span>}
                  </div></th>
                  <td className="rank-value-cell">
                    <span className="rank-score-value">{modelScore(model.score, metric)}</span>
                    <details className="rank-arena-detail">
                      <summary>
                        <span className="sr-only">{model.name} </span>
                        <span className={isPreferenceLeader ? 'rank-preference-lead' : undefined}>{isPreferenceLeader ? preferenceLabel : '선호도'}</span>
                        <span className="rank-arena-value">{measureValues[arenaIndex]}<ChevronDown size={11} aria-hidden="true"/></span>
                        <span className="sr-only"> · {arena.label} 출처</span>
                      </summary>
                      <a href={arena.sourceUrl}>
                        원문<span className="sr-only"> · {model.name} {arena.source}</span> <ArrowUpRight size={10} aria-hidden="true"/>
                      </a>
                    </details>
                  </td>
                  {model.measures.map((value, index) => <td key={snapshot.measures[index].label} className={index === arenaIndex ? 'rank-arena-column' : undefined}>
                      {measureValues[index]}
                      {index === arenaIndex && isPreferenceLeader && <small className="rank-preference-lead">{preferenceLabel}</small>}
                      {metric !== 'overall' && index === 1 && value === 2 && <small className="rank-effort">최소 기준</small>}
                      {index === 0 && model.intelligenceEffort && <small className="rank-effort" aria-label={'추론 강도 ' + model.intelligenceEffort}>{model.intelligenceEffort}</small>}
                    </td>)}
                </tr>
                );
              })}</tbody>
            </table>
          </div>
          {snapshot.measurementDate && <p className="rank-reading-note">
            Arena Text는 두 답변 중 사람들이 선호한 쪽을 집계합니다. AA 원점수와 선호도는{' '}
            <a href="https://www.aib.vote/models/ranking/overall">AIB 종합 순위</a>의 <time dateTime={snapshot.measurementDate}>{snapshot.measurementDate.replaceAll('-', '. ')}</time> 갱신값입니다.
          </p>}
          {services.length > 1 && <Link className="rank-service-comparison" href={'/compare?ids=' + services.map(tool => tool.id).join(',')}>
            <span><strong>서비스 요금·기능 비교</strong><small>{services.map(tool => tool.name).join(' · ')}</small></span>
            <ArrowRight size={16} aria-hidden="true"/>
          </Link>}
        </div>
        <div className="rank-evidence">
          <LandingPodium metric={metric} full/>
          <section id="rank-method" className="rank-method">
            <div className="rank-method-heading">
              <h2>{snapshot.shortName} 평가 기준</h2>
            </div>
            <div className="rank-method-body">
              <p>{snapshot.description}</p>
              <p className="rank-checked">원문 확인 <time dateTime={rankingVerifiedAt}>{rankingVerifiedAt.slice(0, 10).replaceAll('-', '. ')} · {rankingVerifiedAt.slice(11, 16)} KST</time></p>
              <div className="rank-sources">
                <a href={snapshot.methodologyUrl}>{snapshot.source} 산정 기준 <ArrowUpRight size={14}/></a>
                {metric === 'overall' && <>
                  <a href="https://artificialanalysis.ai/ko/models">AA 원지표 <ArrowUpRight size={14}/></a>
                  <a href="https://www.aib.vote/models/ranking/overall">AIB 측정값 <ArrowUpRight size={14}/></a>
                </>}
              </div>
              {access?.modelId === leader.id && <p className="rank-access-note">
                {access.note} <a href={access.sourceUrl}>이용 조건 <ArrowUpRight size={12}/></a>
              </p>}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function AppRanking() {
  return (
    <section>
      <div className="rank-table-title"><h2>한국 App Store 평가 수</h2><time dateTime={storeCheckedAt}>{storeCheckedAt.replaceAll('-', '. ')} 기준</time></div>
      <p className="rank-explainer">대화형 AI 앱 {storeRanking.length}종의 누적 평가 건수를 비교합니다. 별점은 한국 스토어 전체 버전의 평균입니다.</p>
      <div className="rank-table-scroll" role="region" aria-label="앱스토어 평가 비교표" tabIndex={0}>
        <table className="rank-table rank-app-table">
          <thead><tr><th scope="col">순위</th><th scope="col">앱</th><th scope="col">평가 수</th><th scope="col">별점 / 5</th><th scope="col">출처</th></tr></thead>
          <tbody>{storeRanking.map(({ item, rank, tied }) => (
            <tr key={item.toolId}><td className="rank-number-cell">{tied && '공동 '}{String(rank).padStart(2, '0')}</td>
              <th scope="row"><Link className="rank-tool" href={'/tools/' + item.toolId}><img src={item.artwork} alt="" width="38" height="38"/><strong>{item.name}</strong></Link></th>
              <td className="rank-value-cell">{item.ratingCount.toLocaleString('ko-KR')}</td><td>{item.averageRating.toFixed(2)}</td>
              <td><a className="rank-source-link" aria-label={item.name + ' 한국 App Store 원문'} href={item.appStoreUrl}>App Store <ArrowUpRight size={13}/></a></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="rank-mobile-scroll">표를 가로로 밀어 별점과 출처를 확인하세요.</p>
      <div className="rank-sources"><a href={storeSourceUrl}>Apple 집계 원문 <ArrowUpRight size={14}/></a></div>
    </section>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{view?: string}> }) {
  const { view: requested } = await searchParams;
  const view = views.find(item => item.id === requested)?.id ?? 'overall';
  return (
    <main id="main" className="container rankings-page">
      <header className="rank-page-heading">
        <h1>AI 랭킹</h1>
        <p>텍스트 모델의 성능과 앱에 쌓인 사용자 평가를 기준별로 살펴보세요.</p>
      </header>
      <nav className="rank-views" aria-label="랭킹 기준">
        {views.map(item => <Link href={item.id === 'overall' ? '/ranking' : '/ranking?view=' + item.id}
          aria-current={item.id === view ? 'page' : undefined} key={item.id}>{item.label}</Link>)}
      </nav>
      {view === 'community' ? <Ranking/> : view === 'apps' ? <AppRanking/> : <ModelRanking metric={view}/>}
    </main>
  );
}
