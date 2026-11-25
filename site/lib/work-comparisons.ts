import {findTool} from './catalog';

export const documentFocus={key:'documents',axis:'문서 업로드',label:'PDF 분석 조건 비교',terms:['보고서','문서','파일','pdf','도표']};
const workPairs=[
 {ids:['chatgpt','claude'],task:'글쓰기와 파일 분석',summary:'PDF 보고서의 도표 분석 범위, 파일 크기와 슬라이드 공유 조건을 비교하세요.',focus:documentFocus,
  decision:{toolId:'claude',axis:'슬라이드 공유',when:'슬라이드 공개 링크가 필요하면',condition:'조직 계정은 외부 공유를 허용해야 합니다.'},
  keywords:['보고서 작성','문서 작성','문서 편집','PDF 분석','도표 분석','자료 요약','챗GPT','챗지피티','클로드']},
 {ids:['perplexity','gemini'],task:'검색과 자료 조사',summary:'자료를 찾고 근거를 확인할 때 필요한 검색 기능과 요금을 비교하세요.',
  keywords:['리서치','출처 확인','웹 검색','논문 조사','퍼플렉시티','제미나이']},
 {ids:['cursor','github-copilot'],task:'코드 작성과 수정',summary:'코드를 작성하고 고칠 때 쓸 편집 기능과 구독 조건을 비교하세요.',
  keywords:['코딩','코드 편집','리팩터링','코드 자동완성','커서','깃허브 코파일럿']},
];

export const workComparisons=workPairs.flatMap(({ids,task,summary,keywords,decision,focus})=>{
 const first=findTool(ids[0]),second=findTool(ids[1]);
 if(!first||!second)return [];
 return [{id:ids.join(','),href:'/compare?ids='+ids.join(','),tools:[first,second],task,summary,keywords,decision,focus,
  title:first.name+' vs '+second.name}];
});
