import {findTool} from './catalog';

export const documentFocus={key:'documents',axis:'문서 업로드',shortLabel:'PDF 분석',title:'PDF 보고서 분석',label:'PDF 분석 조건 비교',terms:['보고서','문서','파일','pdf','도표']};
const workPairs=[
 {ids:['chatgpt','claude'],topic:'writing',task:'글쓰기와 파일 분석',summary:'PDF 보고서의 도표 분석 범위, 파일 크기와 슬라이드 공유 조건을 비교하세요.',focus:documentFocus,
  decisionAxis:'슬라이드 공유',question:'발표 자료를 누구와 공유하나요?',
  decisions:[
   {toolId:'chatgpt',label:'Space에 초대한 팀원과 공동 편집',shortLabel:'팀원과 슬라이드 편집'},
   {toolId:'claude',label:'관리자가 허용하면 외부에 링크 공유',shortLabel:'관리자 허용 시 외부 공유'}],
  keywords:['보고서 작성','문서 작성','문서 편집','PDF 분석','도표 분석','자료 요약','챗GPT','챗지피티','클로드']},
 {ids:['perplexity','gemini'],topic:'research',task:'검색과 자료 조사',summary:'검색 답변의 원문 인용과 조사에 포함할 수 있는 자료를 비교하세요.',
  decisionAxis:'심층 조사',question:'조사 계획을 어떻게 다루나요?',
  decisions:[
   {toolId:'perplexity',label:'자료를 찾으며 조사 방향을 자동 조정',shortLabel:'조사 방향 자동 조정'},
   {toolId:'gemini',label:'조사 전에 계획과 자료 출처를 직접 선택',shortLabel:'계획·출처 직접 선택'}],
  keywords:['리서치','출처 확인','웹 검색','논문 조사','퍼플렉시티','제미나이']},
 {ids:['cursor','github-copilot'],topic:'coding',task:'코드 작성과 수정',summary:'실행 화면과 코드 변경을 검토하는 방법, 클라우드 작업 환경을 비교하세요.',
  decisionAxis:'변경 사항 검토',question:'코드 변경을 어디서 확인하나요?',
  decisions:[
   {toolId:'cursor',label:'앱의 실행 결과를 영상·스크린샷으로 검토',shortLabel:'실행 화면·영상 검토'},
   {toolId:'github-copilot',label:'풀 리퀘스트에서 코드 수정 제안을 검토',shortLabel:'풀 리퀘스트 검토'}],
  keywords:['코딩','코드 편집','리팩터링','코드 자동완성','커서','깃허브 코파일럿']},
 {ids:['midjourney','adobe-firefly'],topic:'image',task:'참조 이미지로 시안 만들기',summary:'원하는 화풍을 여러 시안에 적용할 때 참조 이미지와 강도를 지정하는 방법을 비교하세요.',
  decisionAxis:'스타일 참조',question:'참조 이미지의 화풍을 얼마나 반영할까요?',
  decisions:[
   {toolId:'midjourney',label:'여러 참조를 섞고 가중치를 숫자로 지정'},
   {toolId:'adobe-firefly',label:'참조 사진을 고르고 슬라이더로 강도 조절'}],
  keywords:['이미지 제작','이미지 생성','이미지 만들기','이미지 스타일','스타일 참조','화풍','디자인 시안','미드저니','어도비 파이어플라이']},
 {ids:['zapier','make'],topic:'automation',task:'조건에 따라 업무 자동화',summary:'주문이나 문의를 조건에 따라 나눌 때 경로와 예외 처리를 설정하는 방법을 비교하세요.',
  decisionAxis:'조건별 경로 분기',question:'조건에 맞는 작업을 어떻게 연결할까요?',
  decisions:[
   {toolId:'zapier',label:'Paths에서 조건과 후속 액션을 묶어 구성'},
   {toolId:'make',label:'캔버스에서 Router를 연결하고 경로별 필터 설정'}],
  keywords:['반복 업무 자동화','워크플로 분기','자동화 경로','작업 자동화','조건 분기','재피어','메이크']},
];

export const workComparisons=workPairs.flatMap(({ids,topic,task,summary,keywords,decisionAxis,question,decisions,focus})=>{
 const first=findTool(ids[0]),second=findTool(ids[1]);
 if(!first||!second)return [];
 const href='/compare?ids='+ids.join(',');
 return [{id:ids.join(','),anchor:'pair-'+ids.join('-'),href,taskHref:focus?href+'&focus='+focus.key:href,tools:[first,second],topic,task,summary,keywords,decisionAxis,question,decisions,focus,
  title:first.name+' vs '+second.name}];
});
