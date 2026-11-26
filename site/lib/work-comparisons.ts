import {findTool} from './catalog';

export const documentFocus={key:'documents',axis:'문서 업로드',label:'PDF 분석 조건 비교',terms:['보고서','문서','파일','pdf','도표']};
const workPairs=[
 {ids:['chatgpt','claude'],task:'글쓰기와 파일 분석',summary:'PDF 보고서의 도표 분석 범위, 파일 크기와 슬라이드 공유 조건을 비교하세요.',focus:documentFocus,
  decisionAxis:'슬라이드 공유',question:'발표 자료를 누구와 공유하나요?',
  decisions:[
   {toolId:'chatgpt',label:'Space에 초대한 팀원과 공동 편집'},
   {toolId:'claude',label:'관리자가 허용하면 외부에 링크 공유'}],
  keywords:['보고서 작성','문서 작성','문서 편집','PDF 분석','도표 분석','자료 요약','챗GPT','챗지피티','클로드']},
 {ids:['perplexity','gemini'],task:'검색과 자료 조사',summary:'검색 답변의 원문 인용과 조사에 포함할 수 있는 자료를 비교하세요.',
  decisionAxis:'심층 조사',question:'조사 계획을 어떻게 다루나요?',
  decisions:[
   {toolId:'perplexity',label:'자료를 찾으며 조사 방향을 자동 조정'},
   {toolId:'gemini',label:'조사 전에 계획과 자료 출처를 직접 선택'}],
  keywords:['리서치','출처 확인','웹 검색','논문 조사','퍼플렉시티','제미나이']},
 {ids:['cursor','github-copilot'],task:'코드 작성과 수정',summary:'실행 화면과 코드 변경을 검토하는 방법, 클라우드 작업 환경을 비교하세요.',
  decisionAxis:'변경 사항 검토',question:'코드 변경을 어디서 확인하나요?',
  decisions:[
   {toolId:'cursor',label:'앱의 실행 결과를 영상·스크린샷으로 검토'},
   {toolId:'github-copilot',label:'풀 리퀘스트에서 코드 수정 제안을 검토'}],
  keywords:['코딩','코드 편집','리팩터링','코드 자동완성','커서','깃허브 코파일럿']},
];

export const workComparisons=workPairs.flatMap(({ids,task,summary,keywords,decisionAxis,question,decisions,focus})=>{
 const first=findTool(ids[0]),second=findTool(ids[1]);
 if(!first||!second)return [];
 return [{id:ids.join(','),href:'/compare?ids='+ids.join(','),tools:[first,second],task,summary,keywords,decisionAxis,question,decisions,focus,
  title:first.name+' vs '+second.name}];
});
