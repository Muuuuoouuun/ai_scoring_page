// Official manufacturer artwork used in model rankings.
// Anthropic: https://www.anthropic.com/images/icons/apple-touch-icon.png
// OpenAI: OAI_OpenAI_Wordmark_Black.svg from https://cdn.openai.com/brand/openai-logos.zip
// Google: https://www.gstatic.com/marketing-cms/assets/images/33/52/d31eb4894f69969b24d075e0d33c/favicon.png=s180
export const modelFamilies = {
  claude: { serviceId: 'claude', vendor: 'Anthropic', mark: '/logos/claude-fable-5-1.png', wordmark: false },
  gpt: { serviceId: 'chatgpt', vendor: 'OpenAI', mark: '/logos/openai-wordmark.svg', wordmark: true },
  gemini: { serviceId: 'gemini', vendor: 'Google', mark: '/logos/google-brand.png', wordmark: false }
};

type ModelResult = {
  id: string;
  name: string;
  family: keyof typeof modelFamilies;
  score: number;
  intelligenceEffort?: string;
  measures: (number | null)[];
};

type RankingSnapshot = {
  name: string;
  shortName: string;
  source: string;
  sourceUrl: string;
  methodologyUrl: string;
  date: string;
  measurementDate?: string;
  scale: string;
  description: string;
  scoreLabel: string;
  measures: { label: string; compactLabel: string; source: string; sourceUrl: string }[];
  results: ModelResult[];
};

// Keep publisher order. Scores are rounded for display by the source and
// should not be used to recompute the source's order or infer a tie.
export const modelRankings: Record<'overall' | 'coding' | 'writing', RankingSnapshot> = {
  overall: {
    name: '모델 지능 지수 순위', shortName: '지능 지수',
    source: '모켓', sourceUrl: 'https://www.moket.kr/rankings',
    methodologyUrl: 'https://www.moket.kr/rankings/methodology', date: '2026-12-09', measurementDate: '2026-12-07',
    scale: 'AA 지수 1위 = 100점',
    description: '순서는 모켓의 텍스트 AI 종합 순위를 따릅니다. 이 표는 모켓이 공개한 AA 지능 지수를 1위 대비 100점으로 환산합니다. AA 원점수의 추론 강도와 별도 지표인 Arena Text 선호도는 AIB 표기를 따릅니다. GPT-6.2 Astra는 모켓의 Xhigh와 AIB의 Max가 모두 원점수 62점입니다.',
    scoreLabel: '지능 점수',
    measures: [
      { label: 'AA 원점수', compactLabel: 'AA 원점수', source: 'Artificial Analysis 지능 지수', sourceUrl: 'https://artificialanalysis.ai/ko/models' },
      { label: 'Arena Text 선호도', compactLabel: '선호도', source: 'Arena Text 답변 선호도', sourceUrl: 'https://arena.ai/leaderboard/text' }
    ],
    results: [
      { id: 'claude-fable-5.2', name: 'Claude Fable 5.2', family: 'claude', score: 100, intelligenceEffort: 'Max', measures: [65, 1502] },
      { id: 'gemini-4-neon', name: 'Gemini 4 Neon', family: 'gemini', score: 95, intelligenceEffort: 'Extra High', measures: [62, 1512] },
      { id: 'gpt-6.2-astra', name: 'GPT-6.2 Astra', family: 'gpt', score: 95, intelligenceEffort: 'Max', measures: [62, 1467] },
      { id: 'gemini-4-carbon-high', name: 'Gemini 4 Carbon', family: 'gemini', score: 92, intelligenceEffort: 'High', measures: [60, 1527] },
      { id: 'claude-opus-5.5', name: 'Claude Opus 5.5', family: 'claude', score: 91, intelligenceEffort: 'Max', measures: [59, 1507] }
    ]
  },
  coding: {
    name: '코딩 모델 순위', shortName: '코딩', source: 'AIB',
    sourceUrl: 'https://www.aib.vote/models/ranking/coding', methodologyUrl: 'https://www.aib.vote/models/ranking/coding',
    date: '2026-12-07', scale: '평가 모델 평균 = 100점',
    description: 'AIB가 코딩 평가 19종을 종합한 순위입니다. 평가 두 개 이상에 결과가 있는 모델이 대상입니다.',
    scoreLabel: '코딩 점수',
    measures: [
      { label: 'Arena Coding', compactLabel: '선호도', source: 'AIB의 Arena Coding 측정값', sourceUrl: 'https://www.aib.vote/benchmarks/arena-coding' },
      { label: '반영 벤치마크 수', compactLabel: '벤치마크 수', source: 'AIB 코딩 순위에 반영된 평가', sourceUrl: 'https://www.aib.vote/models/ranking/coding' }
    ],
    results: [
      { id: 'claude-opus-5.5', name: 'Claude Opus 5.5', family: 'claude', score: 130.8, measures: [1547, 9] },
      { id: 'gemini-4-carbon-high', name: 'Gemini 4 Carbon', family: 'gemini', score: 130.2, measures: [1567, 4] },
      { id: 'gemini-4-neon', name: 'Gemini 4 Neon', family: 'gemini', score: 129.6, measures: [1558, 3] },
      { id: 'claude-fable-5.1', name: 'Claude Fable 5.1', family: 'claude', score: 127.0, measures: [1534, 14] },
      { id: 'gpt-6-astra', name: 'GPT-6 Astra', family: 'gpt', score: 126.9, measures: [1548, 14] }
    ]
  },
  writing: {
    name: '글쓰기·대화 모델 순위', shortName: '글쓰기·대화', source: 'AIB',
    sourceUrl: 'https://www.aib.vote/models/ranking/writing', methodologyUrl: 'https://www.aib.vote/models/ranking/writing',
    date: '2026-12-07', scale: '평가 모델 평균 = 100점',
    description: 'AIB가 글쓰기와 대화 관련 평가 10종을 종합한 순위입니다. 두 개 이상의 평가를 반영하며, 같은 표시 점수는 출처에서 제공한 순서를 따릅니다.',
    scoreLabel: '글쓰기 점수',
    measures: [
      { label: 'Arena 글쓰기', compactLabel: '선호도', source: 'AIB의 Arena 글쓰기 측정값', sourceUrl: 'https://www.aib.vote/benchmarks/arena-industry-writing' },
      { label: '반영 벤치마크 수', compactLabel: '벤치마크 수', source: 'AIB 글쓰기 순위에 반영된 평가', sourceUrl: 'https://www.aib.vote/models/ranking/writing' }
    ],
    results: [
      { id: 'gemini-4-carbon-high', name: 'Gemini 4 Carbon', family: 'gemini', score: 136.2, measures: [1528, 5] },
      { id: 'gemini-4-argon', name: 'Gemini 4 Argon', family: 'gemini', score: 134.6, measures: [1521, 7] },
      { id: 'claude-opus-5.5', name: 'Claude Opus 5.5', family: 'claude', score: 128.1, measures: [1518, 8] },
      { id: 'gemini-4-neon', name: 'Gemini 4 Neon', family: 'gemini', score: 127.1, measures: [1507, 5] },
      { id: 'claude-fable-5', name: 'Claude Fable 5', family: 'claude', score: 127.0, measures: [1509, 9] }
    ]
  }
};

export function measureLeaders(results: ModelResult[], column: number) {
  const measured = results.flatMap(model => {
    const value = model.measures[column];
    return typeof value === 'number' && Number.isFinite(value) ? [{model, value}] : [];
  });
  if (measured.length < 2) return [];
  const highest = Math.max(...measured.map(item => item.value));
  return measured.filter(item => item.value === highest);
}

export const rankingVerifiedAt = '2026-12-10T02:10:37+09:00';

export type ModelMetric = keyof typeof modelRankings;
export type RankingOrigin={href:string;label:string;peers:{serviceId:string;reason:string}[]};

export function rankingOriginForService(metric:unknown,modelId:unknown,serviceId:string):RankingOrigin|null{
  if(typeof metric!=='string'||!Object.hasOwn(modelRankings,metric))return null;
  const snapshot=modelRankings[metric as ModelMetric];
  const index=snapshot.results.findIndex(model=>model.id===modelId&&modelFamilies[model.family].serviceId===serviceId);
  if(index<0)return null;
  const seen=new Set([serviceId]);
  const peers=snapshot.results.flatMap((model,i)=>{
    const other=modelFamilies[model.family].serviceId;
    if(seen.has(other))return [];
    seen.add(other);
    return [{serviceId:other,reason:snapshot.shortName+' '+(i+1)+'위 · '+model.name}];
  });
  const model=snapshot.results[index];
  return {href:'/ranking?view='+metric+'#model-'+model.id,label:snapshot.shortName+' '+(index+1)+'위 · '+model.name,peers};
}

export function modelScore(score: number, metric: ModelMetric) {
  return metric === 'overall' ? score.toString() : score.toFixed(1);
}
