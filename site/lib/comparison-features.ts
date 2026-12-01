import type {Feature,Tool} from './catalog';
import {documentFocus} from './comparison-focus';
import {documentedCapabilities} from './tool-similarity';

type Fact=Pick<Feature,'description'|'condition'|'sourceUrl'|'checkedAt'>&{
 shortDescription?:string;
 sourceLabel?:string;
 fileLimits?:{label:string;value:string}[];
};
type FeatureRow={label:string;note:string;features:Map<string,Fact>;curated:boolean};
type Axis={label:string;note:string;tools:Record<string,Fact>};

const githubCloud='https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github';
const cursorCloud='https://cursor.com/docs/cloud-agent/capabilities';
const checkedAt='2026-11-26';
const axes:Axis[]=[
 {label:'스타일 참조',note:'참조 이미지와 화풍 강도',tools:{
  midjourney:{description:'여러 참조의 화풍을 섞고 가중치 지정',sourceLabel:'스타일 참조 안내',condition:'텍스트 프롬프트에 참조 이미지를 더합니다. --sw 값은 0~1,000이며 Discord에서는 이미지마다 가중치를 줄 수 있습니다.',sourceUrl:'https://docs.midjourney.com/hc/en-us/articles/32180011136653-Style-Reference',checkedAt},
  'adobe-firefly':{description:'참조 이미지를 선택해 슬라이더로 조절',sourceLabel:'이미지 스타일 설정',condition:'Firefly Image 모델에서 내 이미지나 갤러리 이미지를 고르면 강도 슬라이더가 나타납니다.',sourceUrl:'https://helpx.adobe.com/kr/firefly/web/work-with-images/generate-images/set-styles-for-image-generation.html',checkedAt},
 }},
 {label:'조건별 경로 분기',note:'조건 설정 · 예외 처리',tools:{
  zapier:{description:'Classic Zap의 Paths로 조건별 작업 연결',sourceLabel:'Classic Zap의 Paths 설정',condition:'Professional·Team·Enterprise 플랜에서 사용합니다. 그룹마다 최대 10개 경로를 두고, 그중 하나를 기본 경로로 지정할 수 있습니다.',sourceUrl:'https://help.zapier.com/hc/en-us/articles/8496288555917-Add-branching-logic-to-Classic-Zaps-with-Paths',checkedAt:'2026-12-02'},
  make:{description:'Router로 경로를 나누고 필터 연결',sourceLabel:'Router 사용법',condition:'경로의 처리 순서를 지정할 수 있습니다. 다른 필터에 맞지 않는 데이터는 마지막 예외 경로로 보낼 수 있습니다.',sourceUrl:'https://help.make.com/router',checkedAt},
 }},
 {label:'자동화 사용량',note:'작업 실행 시 요금 계산 단위',tools:{
  zapier:{description:'성공한 액션을 태스크로 계산',sourceLabel:'태스크 기준 요금',condition:'Classic Zap을 시작하는 트리거와 Paths 자체는 태스크를 쓰지 않습니다. 일부 액션은 한 번 성공해도 여러 태스크를 씁니다.',sourceUrl:'https://zapier.com/pricing',checkedAt:'2026-12-02'},
  make:{description:'모듈 실행을 크레딧으로 계산',sourceLabel:'크레딧 기준 요금',condition:'대부분의 액션은 1크레딧을 쓰며 일부 AI 기능은 더 씁니다. Router 자체는 크레딧을 쓰지 않습니다.',sourceUrl:'https://www.make.com/pricing',checkedAt},
 }},
 {label:'답변 출처',note:'검색 결과에서 원문 확인',tools:{
  perplexity:{description:'답변마다 원문 인용',sourceLabel:'검색 답변과 인용 안내',condition:'웹 검색 답변의 인용 링크를 열어 근거를 확인합니다.',sourceUrl:'https://www.perplexity.ai/help-center/en/articles/10352155-what-is-perplexity',checkedAt},
  gemini:{description:'출처가 있는 답변에 링크 표시',sourceLabel:'답변 출처 확인 방법',condition:'답변 옆이나 아래에서 관련 자료를 엽니다. 일부 답변에는 링크가 없습니다.',sourceUrl:'https://support.google.com/gemini/answer/14143489?hl=en',checkedAt},
 }},
 {label:'심층 조사',note:'조사 계획과 자료 선택',tools:{
  perplexity:{description:'자료를 읽으며 조사 계획 자동 조정',sourceLabel:'딥 리서치 사용 안내',condition:'Pro·Max와 해당 기업 플랜에서 제공합니다. 개인 Pro·Max에는 월 사용 한도가 있습니다.',sourceUrl:'https://www.perplexity.ai/help-center/en/articles/10738684-what-is-research-mode',checkedAt},
  gemini:{description:'실행 전 조사 계획 직접 수정',sourceLabel:'딥 리서치 보고서',condition:'Google 검색과 내 자료를 선택합니다. Gmail·Drive 자료를 쓰려면 Workspace 연결이 필요합니다.',sourceUrl:'https://support.google.com/gemini/answer/15719111?hl=en',checkedAt},
 }},
 {label:'변경 사항 검토',note:'코드를 반영하기 전 확인',tools:{
  cursor:{description:'실행 화면을 영상·스크린샷으로 확인',sourceLabel:'클라우드 에이전트',condition:'클라우드 에이전트가 앱을 실행해 결과를 기록합니다. GitHub PR 본문에 넣으려면 공유 설정을 켜세요.',sourceUrl:cursorCloud,checkedAt},
  'github-copilot':{description:'PR의 코드 변경과 수정 제안 확인',sourceLabel:'PR 리뷰 안내',condition:'GitHub에서 리뷰를 요청하거나 자동 리뷰를 설정하고, 제안된 변경을 골라 적용합니다.',sourceUrl:'https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/copilot-code-review',checkedAt},
 }},
 {label:'클라우드 작업 환경',note:'코드를 실행할 환경과 권한',tools:{
  cursor:{description:'에이전트마다 독립된 가상 머신',sourceLabel:'클라우드 에이전트',condition:'원격 데스크톱에서 앱을 열고 브라우저로 직접 테스트할 수 있습니다.',sourceUrl:cursorCloud,checkedAt},
  'github-copilot':{description:'클라우드·GitHub Actions·원격 환경',sourceLabel:'GitHub의 Copilot 작업 환경',condition:'클라우드 세션은 지원 클라이언트에서 이어갑니다. 저장소 쓰기 권한이 없으면 읽기만 가능합니다.',sourceUrl:githubCloud,checkedAt},
 }},
];

const documentAxes:Record<string,{note:string;tools:Record<string,Pick<Fact,'description'|'shortDescription'|'condition'|'sourceLabel'|'fileLimits'>>}>={
 '문서 업로드':{note:'PDF 도표 분석 · 파일당 한도',tools:{
  chatgpt:{
   description:'직접 첨부한 PDF의 도표·이미지 분석',shortDescription:'첨부 PDF 도표 분석',sourceLabel:'파일 업로드 안내',
   fileLimits:[{label:'문서 용량',value:'512MB'},{label:'텍스트',value:'200만 토큰'}],
   condition:'프로젝트 파일이나 GPT 지식에 저장하면 이미지가 빠질 수 있습니다.',
  },
  claude:{
   description:'100쪽까지 PDF 도표·이미지 분석',shortDescription:'100쪽까지 도표 분석',sourceLabel:'PDF 업로드 한도',
   fileLimits:[{label:'채팅',value:'500MB'},{label:'프로젝트',value:'30MB'}],
   condition:'101~1,000쪽은 텍스트만 읽습니다. 1,000쪽을 넘으면 업로드할 수 없습니다.',
  },
 }},
 '슬라이드 공유':{note:'공동 편집 · 외부 공유',tools:{
  chatgpt:{description:'Space 안에서 공동 편집',sourceLabel:'슬라이드 공동 편집 안내',condition:'공개 링크는 제공하지 않습니다. Space가 있는 Plus·Pro·Business·Enterprise 계정에 순차 제공됩니다.'},
  claude:{description:'조직 밖에도 링크로 공유',sourceLabel:'슬라이드 공유 업데이트',condition:'무료 플랜에서도 제작할 수 있습니다. 조직의 외부 공유는 관리자 설정에 따릅니다.'},
 }},
};

export function supportedComparisonFocus(tools:Tool[],requested:unknown){
 return requested===documentFocus.key&&comparisonFeatures(tools).some(row=>row.label===documentFocus.axis)?documentFocus.key:undefined;
}

export function comparisonFeatures(tools:Tool[]):FeatureRow[]{
 const rows=new Map<string,FeatureRow>();
 function add(label:string,toolId:string,feature:Fact,curated:boolean,note='이용 범위와 조건'){
  const row=rows.get(label)||{label,note,features:new Map<string,Fact>(),curated};
  if(!row.features.has(toolId))row.features.set(toolId,feature);
  rows.set(label,row);
 }
 // Prefer the same task on both sides. A fact belongs only to the tool its source covers.
 for(const [label,axis] of Object.entries(documentAxes)){
  for(const tool of tools){
   const feature=tool.features.find(item=>item.comparisonAxis===label&&item.status!=='unknown'&&item.sourceUrl);
   if(feature)add(label,tool.id,{...feature,...axis.tools[tool.id]},true,axis.note);
  }
 }
 for(const axis of axes){
  for(const tool of tools){
   const fact=axis.tools[tool.id];
   if(fact)add(axis.label,tool.id,fact,true,axis.note);
  }
 }
 for(const tool of tools){
  const documented=tool.features.filter(feature=>feature.status!=='unknown'&&feature.sourceUrl);
  for(const feature of documented){
   if(feature.comparisonAxis)add(feature.comparisonAxis,tool.id,feature,true);
  }
  const capabilities=documentedCapabilities(tool);
  for(const capability of capabilities)add(capability.label,tool.id,capability.features[0],false);
  if(!capabilities.length&&!documented.some(feature=>feature.comparisonAxis)&&documented[0])add(documented[0].name,tool.id,documented[0],false);
 }
 const ranked=[...rows.values()].sort((a,b)=>b.features.size-a.features.size||Number(b.curated)-Number(a.curated));
 if(tools.length===1)return ranked.slice(0,2);
 const selected=ranked.filter(row=>row.features.size>1).slice(0,2);
 for(const tool of tools){
  if(selected.some(row=>row.features.has(tool.id)))continue;
  const row=ranked.find(row=>row.features.has(tool.id));
  if(row)selected.push(row);
 }
 return selected;
}
