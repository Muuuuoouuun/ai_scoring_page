import type { Metadata } from 'next';
import Ranking from '@/components/Ranking';
import LandingPodium from '@/components/LandingPodium';
import ServicePodium from '@/components/ServicePodium';
import InPageJump from '@/components/InPageJump';
import LegacyRankingFragment from '@/components/LegacyRankingFragment';
import RankMeasureToggle from '@/components/RankMeasureToggle';
import ModelTableRegion from '@/components/ModelTableRegion';
import Link from '@/components/Link';
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight } from '@/components/Icons';
import { findTool } from '@/lib/catalog';
import { getToolPricing } from '@/lib/tool-pricing';
import { storeRankings, type StoreView } from '@/lib/app-store-ranking';
import { measureLeaders, modelFamilies, modelRankings, modelScore, rankingVerifiedAt, type ModelMetric } from '@/lib/model-rankings';
import './ranking.css';

type View = ModelMetric | StoreView | 'community';
type RankingPageProps = {searchParams: Promise<{view?: string | string[]; measures?: string | string[]}>};
const serviceViews = [
  {id:'apps',label:'앱 평가 수'}, {id:'ratings',label:'앱 별점'}, {id:'community',label:'커뮤니티 참여'},
] as const;
const modelViews = [
  {id:'overall',label:'지능 지수'}, {id:'coding',label:'코딩'}, {id:'writing',label:'글쓰기·대화'},
] as const;
const views = [...serviceViews,...modelViews];

function currentView(requested?:string|string[]){
  return views.find(item=>item.id===requested)??serviceViews[0];
}

function serviceView(view:View):view is StoreView|'community' {
  return view==='apps'||view==='ratings'||view==='community';
}

export async function generateMetadata({searchParams}:RankingPageProps):Promise<Metadata>{
  const view=currentView((await searchParams).view);
  return serviceView(view.id)
    ? {title:'AI 서비스 랭킹 · '+view.label,description:'한국 앱스토어의 평가 수와 별점, AIs 커뮤니티의 후기 참여자 수를 기준별로 비교하고 서비스의 기능과 요금을 확인하세요.'}
    : {title:'AI 모델 랭킹 · '+view.label,description:modelRankings[view.id].description};
}

function StoreAppLogo({artwork,size}:{artwork:string;size:number}) {
  return <img className="rank-service-emblem" src={artwork} alt="" width={size} height={size}/>;
}

function ModelRanking({metric, showMeasures}: {metric:ModelMetric; showMeasures:boolean}) {
  const snapshot = modelRankings[metric];
  const arenaIndex = metric === 'overall' ? 1 : 0;
  const preferenceLeaders = metric === 'overall' ? measureLeaders(snapshot.results, arenaIndex) : [];
  const preferenceLabel = preferenceLeaders.length > 1 ? '선호도 공동 최고' : '선호도 최고';
  const leader = snapshot.results[0];
  const leadingScore = leader.score;
  const access = getToolPricing(modelFamilies[leader.family].serviceId)?.modelAccess;
  const serviceIds = [...new Set(snapshot.results.map(model => modelFamilies[model.family].serviceId))];
  const services = serviceIds.flatMap(id => findTool(id) ?? []).slice(0, 3);
  return (
    <>
      <div className="rank-brief">
        <div className="rank-comparison">
          <div className="rank-table-title" id="rank-table">
            <h2>{metric === 'writing' ? snapshot.shortName : snapshot.scoreLabel} 상위 {snapshot.results.length}개</h2>
            <a href={snapshot.sourceUrl} className="rank-scale">{snapshot.source} 전체 순위 <ArrowUpRight size={13} aria-hidden="true"/></a>
          </div>
          <div className="rank-model-context">
            <p className="rank-context" id="rank-score-scale"><strong>{snapshot.scale}</strong> · <time dateTime={snapshot.date}>{snapshot.date.replaceAll('-', '. ')} 기준</time></p>
            <details className="rank-score-guide">
              <summary aria-describedby="rank-score-scale">
                <span className="rank-guide-action">점수 읽는 법</span>
              </summary>
              <dl>
                <dt>{snapshot.scoreLabel}</dt>
                <dd>{metric === 'overall' ? '각 모델의 AA 원점수를 1위 모델의 AA 원점수로 나누고 100을 곱합니다.' : '평가 대상 모델의 평균이 100점입니다. 100점보다 높으면 평균보다 좋은 결과입니다.'}</dd>
                {metric === 'overall' && <>
                  <dt>AA 원점수</dt><dd>Artificial Analysis가 측정한 지능 점수입니다. Max, High 등은 측정할 때 사용한 추론 강도입니다.</dd>
                </>}
                <dt>답변 선호도</dt><dd>Arena에서 사람들이 두 답변 중 어느 쪽을 골랐는지 집계한 점수입니다.</dd>
                {metric !== 'overall' && <>
                  <dt>벤치마크 수</dt><dd>이 모델의 점수에 반영한 평가 개수입니다. 2개 이상이어야 순위에 포함됩니다.</dd>
                </>}
              </dl>
              <a href="#rank-method">산정 기준과 출처 보기</a>
            </details>
            <RankMeasureToggle metric={metric} initiallyExpanded={showMeasures}/>
          </div>
          <p className="rank-model-insight">
            {metric === 'overall' ? <>
              <span className="rank-result-leader">지능 점수 1위 <a href={'#model-'+leader.id}>{leader.name}</a></span>
              {preferenceLeaders.length > 0 && <span className="rank-preference-summary">
                답변 선호도 {preferenceLeaders.length > 1 ? '공동 ' : ''}1위{' '}
                {preferenceLeaders.map(({model}, index) => <span key={model.id}>{index > 0 && ', '}<a href={'#model-'+model.id}>{model.name}</a></span>)}{' '}
                <span className="rank-preference-points">({preferenceLeaders[0].value.toLocaleString('ko-KR')}점)</span>
              </span>}
            </> : <>1위 {modelScore(leadingScore, metric)}점은 평균보다 {(leadingScore - 100).toFixed(1)}점 높습니다.</>}
          </p>
          <ModelTableRegion>
            <table id="model-results-table" className="rank-table rank-model-table" data-metric={metric}>
              <thead>
                <tr>
                  <th scope="col">순위</th>
                  <th scope="col" aria-label="모델 및 서비스"><span className="rank-identity-head">
                    <span>모델</span><span><span className="rank-head-dot"> · </span>서비스</span>
                  </span></th>
                  <th scope="col" aria-sort="descending">
                    <a href={snapshot.methodologyUrl}>
                      <span className="rank-label-wide">{snapshot.scoreLabel}</span><span className="rank-label-narrow">{metric === 'overall' ? '지능 점수' : '지수'}</span><span className="rank-order-marker" aria-hidden="true">↓</span>
                      <span className="sr-only"> 산정 방법</span>
                    </a>
                  </th>
                  {snapshot.measures.map((measure, index) => (
                    <th scope="col" key={measure.label} className={'rank-measure-column'+(index === arenaIndex ? ' rank-arena-column' : '')}>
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
                const storeEntry=storeRankings.apps.find(({item})=>item.toolId===family.serviceId);
                const serviceLabel=service && service.name+(storeEntry?' 앱':' 서비스');
                const lastWordStart = model.name.lastIndexOf(' ') + 1;
                const isPreferenceLeader = preferenceLeaders.some(leader => leader.model.id === model.id);
                const measureValues = model.measures.map((value, i) =>
                  value?.toLocaleString('ko-KR', metric === 'overall' && i === 0
                    ? { minimumFractionDigits: 1, maximumFractionDigits: 1 } : undefined) ?? '—'
                );
                return (
                <tr id={'model-' + model.id} key={model.id} tabIndex={-1}>
                  <td className="rank-number-cell">{String(index + 1).padStart(2, '0')}</td>
                  <th scope="row"><div className="rank-tool rank-model-identity" data-wordmark={family.wordmark||undefined}>
                    <img src={family.mark} alt={family.vendor} width={family.wordmark?67:38} height={family.wordmark?30:38}/>
                    <a className="rank-model-name" href={'https://www.aib.vote/models/' + model.id} aria-label={model.name+' 측정 원문'}>
                      <span className="rank-model-maker" aria-hidden="true"><span>{family.vendor}</span> 모델</span>
                      <strong>{model.name.slice(0, lastWordStart)}<span className="rank-name-end">{model.name.slice(lastWordStart)} <ArrowUpRight size={11} aria-hidden="true"/></span></strong>
                    </a>
                    {service&&<span className="rank-service-actions">
                      <Link className="rank-model-service" href={'/tools/'+service.id} aria-label={serviceLabel+' 상세'}>
                        {storeEntry&&<StoreAppLogo artwork={storeEntry.item.artwork} size={18}/>}
                        {serviceLabel}<ChevronRight size={12} aria-hidden="true"/>
                      </Link>
                      {storeEntry&&<Link className="rank-app-standing" href={'/ranking?view=apps#service-'+service.id}
                        aria-label={service.name+' 한국 앱스토어 평가 수 '+(storeEntry.tied?'공동 ':'')+storeEntry.rank+'위, 서비스 집계 보기'}>
                        <span className="rank-standing-label"><span className="rank-standing-prefix">앱&nbsp;</span>평가 수 {storeEntry.tied?'공동 ':''}{storeEntry.rank}위</span>
                      </Link>}
                      <Link className="rank-peer-link" href={'/compare?ids='+service.id+'&ranking='+metric+'&model='+model.id} aria-label={service.name+'의 비교 상대 고르기'}>비교<span className="rank-peer-verb">하기</span></Link>
                    </span>}
                  </div></th>
                  <td className="rank-value-cell">
                    <span className="rank-score-value">{modelScore(model.score, metric)}</span>
                  </td>
                  {model.measures.map((value, index) => <td key={snapshot.measures[index].label} className={'rank-measure-column'+(index === arenaIndex ? ' rank-arena-column' : '')}>
                      <span className="rank-measure-key" aria-hidden="true">{index===arenaIndex?'Arena 선호도':snapshot.measures[index].compactLabel}</span>
                      {measureValues[index]}
                      {index === arenaIndex && isPreferenceLeader && <small className="rank-preference-lead">{preferenceLabel}</small>}
                      {metric !== 'overall' && index === 1 && value === 2 && <small className="rank-effort">최소 기준</small>}
                      {index === 0 && model.intelligenceEffort && <small className="rank-effort" aria-label={'추론 강도 ' + model.intelligenceEffort}>{model.intelligenceEffort}</small>}
                    </td>)}
                </tr>
                );
              })}</tbody>
            </table>
          </ModelTableRegion>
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

function AppRanking({view}:{view:StoreView}) {
  const ranking=storeRankings[view];
  const byRating=view==='ratings';
  const leaders=ranking.slice(0,2).map(({item})=>item);
  const otherView=byRating?'apps':'ratings';
  const otherLeaders=storeRankings[otherView].filter(entry=>entry.rank===1);
  const first=otherLeaders[0]?.item;
  return (
    <section className="rank-service-report" aria-label={byRating?'한국 앱스토어 별점':'한국 앱스토어 평가 수'}>
      <div className="rank-service-layout">
        <div className="rank-service-summary">
          <ServicePodium full view={view}/>
          {first&&<Link className="rank-other-leader" href={'/ranking?view='+otherView+'#'+(otherLeaders.length===1?'service-'+first.toolId:'service-report-heading')}>
            <span className="rank-other-result">
              <span>{byRating?'평가 수':'별점'} {otherLeaders.length>1?'공동 ':''}1위</span>
              <strong>{otherLeaders.map(({item})=>item.name).join(' · ')}</strong>
              <b>{byRating?first.ratingCount.toLocaleString('ko-KR')+'건':first.averageRating.toFixed(2)+'점'}</b>
            </span>
            <span className="rank-other-action">순위 보기 <ArrowRight size={15} aria-hidden="true"/></span>
          </Link>}
        </div>
        <section className="rank-service-results" aria-labelledby="service-report-heading">
          <header className="rank-service-heading">
            <h2 id="service-report-heading" tabIndex={-1}>서비스별 평가</h2>
            {leaders.length===2&&<Link className="rank-leading-comparison" href={'/compare?ids='+leaders.map(item=>item.toolId).join(',')}>
              {leaders.map(item=>item.name).join(' · ')} 비교 <ArrowRight size={15} aria-hidden="true"/>
            </Link>}
          </header>
          <div className="rank-table-scroll" role="region" aria-label="한국 앱스토어 평가 비교표" tabIndex={0}>
            <table className="rank-table rank-app-table" data-sort={view} aria-labelledby="service-report-heading">
              <thead><tr>
                <th scope="col">순위</th><th scope="col">서비스</th>
                <th scope="col" aria-sort={byRating?undefined:'descending'}>
                  {byRating?<Link className="rank-sort-link" href="/ranking?view=apps#service-report-heading" aria-label="평가 수 많은 순으로 정렬">평가 수</Link>
                    :<>평가 수 <span aria-hidden="true">↓</span></>}
                </th>
                <th scope="col" aria-sort={byRating?'descending':undefined}>
                  {byRating?<>별점 <span className="rank-stars-scale">/ 5</span><span aria-hidden="true"> ↓</span></>
                    :<Link className="rank-sort-link" href="/ranking?view=ratings#service-report-heading" aria-label="별점 높은 순으로 정렬">별점 <span className="rank-stars-scale">/ 5</span></Link>}
                </th>
              </tr></thead>
              <tbody>{ranking.map(({item,rank,tied})=>{
                const modelIndex=modelRankings.overall.results.findIndex(result=>modelFamilies[result.family].serviceId===item.toolId);
                const model=modelRankings.overall.results[modelIndex];
                return <tr id={'service-'+item.toolId} tabIndex={-1} key={item.toolId}>
                  <td className="rank-number-cell">{tied&&<small>공동 </small>}{String(rank).padStart(2,'0')}</td>
                  <th scope="row">
                    <div className="rank-service-identity">
                      <Link className="rank-service-name" href={'/tools/'+item.toolId} aria-label={item.name+' 서비스 상세'}>
                        <StoreAppLogo artwork={item.artwork} size={40}/><strong>{item.name}</strong>
                      </Link>
                      <Link className="rank-service-peer" href={'/compare?ids='+item.toolId} aria-label={item.name+'의 비교 상대 고르기'}>비교<ChevronRight size={12} aria-hidden="true"/></Link>
                      {model?<Link className="rank-related-model" href={'/ranking?view=overall#model-'+model.id}
                        aria-label={item.name+' 관련 모델 '+model.name+'의 지능 지수 '+(modelIndex+1)+'위'}>
                        <span>모델 {modelIndex+1}위</span> <strong>{model.name}</strong><ChevronRight size={12} aria-hidden="true"/>
                      </Link>:<span className="rank-model-unlisted">지능 상위 {modelRankings.overall.results.length}개에 관련 모델 없음</span>}
                    </div>
                  </th>
                  <td className="rank-value-cell"><span className="rank-cell-label" aria-hidden="true">평가 수</span>{item.ratingCount.toLocaleString('ko-KR')}</td>
                  <td><span className="rank-cell-label" aria-hidden="true">별점</span><a className="rank-rating-source" href={item.appStoreUrl} aria-label={item.name+' 별점 '+item.averageRating.toFixed(2)+' / 5, 한국 App Store 원문'}>
                    {item.averageRating.toFixed(2)} <ArrowUpRight size={12} aria-hidden="true"/>
                  </a></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        </section>
        <dl className="rank-measures-guide" aria-label="순위 읽는 법">
          <dt>평가 수</dt><dd>한국 앱스토어에서 별점을 남긴 횟수</dd>
          <dt>별점</dt><dd>전체 버전 평균 (5점 만점){byRating&&' · 소수 둘째 자리까지 같으면 공동 순위'}</dd>
          <dt>관련 모델</dt><dd>지능 지수 상위 {modelRankings.overall.results.length}개 중 같은 제공사의 최고 순위 모델</dd>
        </dl>
      </div>
    </section>
  );
}

export default async function Page({searchParams}:RankingPageProps) {
  const {view:requested, measures}=await searchParams;
  const {id:view}=currentView(requested);
  const isService=serviceView(view);
  return (
    <main id="main" className={'container rankings-page'+(isService?'':' rankings-model-page')}>
      {requested===undefined&&<LegacyRankingFragment/>}
      <header className="rank-page-heading">
        <h1>{isService?'AI 서비스 랭킹':'AI 모델 성능 랭킹'}</h1>
        {(view==='apps'||view==='ratings')&&storeRankings[view].length>0&&
          <InPageJump className="rank-jump-to-table" href="#service-report-heading" aria-label="전체 순위 보기">전체 순위 <ChevronDown size={14} aria-hidden="true"/></InPageJump>}
      </header>
      <nav className="rank-sections" aria-label="랭킹 종류">
        <Link href="/ranking" aria-current={isService?'true':undefined}>서비스 랭킹</Link>
        <Link href="/ranking?view=overall" aria-current={!isService?'true':undefined}>모델 랭킹</Link>
      </nav>
      {requested===undefined&&<noscript>
        <a className="rank-bookmark" id="rank-table" href="/ranking?view=overall#rank-table">모델 지능 점수 표 보기</a>
        {modelRankings.overall.results.map(model=><a className="rank-bookmark" id={'model-'+model.id}
          href={'/ranking?view=overall#model-'+model.id} key={model.id}>{model.name} 모델 순위 보기</a>)}
        <a className="rank-bookmark" id="rank-method" href="/ranking?view=overall#rank-method">모델 지능 지수 산정 기준 보기</a>
      </noscript>}
      <nav className="rank-views" aria-label={isService?'서비스 랭킹 기준':'모델 랭킹 기준'}>
        {(isService?serviceViews:modelViews).map(item=><Link href={'/ranking?view='+item.id}
          aria-current={item.id===view?'page':undefined} key={item.id}>{item.label}</Link>)}
      </nav>
      {view==='community'?<Ranking/>:serviceView(view)?<AppRanking view={view}/>:<ModelRanking metric={view} showMeasures={measures==='1'}/>}
    </main>
  );
}
