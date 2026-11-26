import {Clapperboard,Code,Globe,Image as ImageIcon,Mic,PencilLine,Users,Workflow,type LucideIcon} from 'lucide-react';

type Topic={id:string;name:string;icon:LucideIcon;jobs:[string,string][]};
export const searchTopics:Topic[]=[
  {id:'writing',name:'글쓰기',icon:PencilLine,jobs:[['문서 초안 쓰기','문서 초안'],['글 다듬기·퇴고','퇴고'],['발표 자료 만들기','슬라이드'],['아이디어 정리','아이디어']]},
  {id:'research',name:'조사',icon:Globe,jobs:[['웹 리서치·출처 확인','출처 확인'],['논문·보고서 읽기','PDF'],['자료 요약','자료 요약'],['학습·노트','노트']]},
  {id:'coding',name:'코딩',icon:Code,jobs:[['코드 작성·리뷰','코드']]},
  {id:'image',name:'이미지',icon:ImageIcon,jobs:[['이미지 만들기','이미지 생성'],['이미지 편집','이미지 편집']]},
  {id:'video',name:'영상',icon:Clapperboard,jobs:[['영상 만들기','영상 생성'],['영상 편집','영상 편집']]},
  {id:'audio',name:'음성',icon:Mic,jobs:[['음성 만들기·더빙','음성 합성'],['받아쓰기·전사','전사']]},
  {id:'meeting',name:'회의·팀',icon:Users,jobs:[['회의 기록·요약','회의'],['팀 지식 정리','위키']]},
  {id:'automation',name:'자동화·데이터',icon:Workflow,jobs:[['반복 업무 자동화','자동화'],['데이터 정리·분석','데이터 분석'],['고객 응대','고객']]},
];
