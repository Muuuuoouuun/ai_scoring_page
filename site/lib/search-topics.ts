import type {LucideIcon} from 'lucide-react';
import {Clapperboard,Code,FileText,Globe,Image as ImageIcon,Mic,Users,Workflow} from '@/components/Icons';

type Topic={id:string;name:string;icon:LucideIcon;jobs:[string,string][]};
export const homeFunctionTopics:Topic[]=[
  {id:'image',name:'이미지 생성',icon:ImageIcon,jobs:[['이미지 만들기','이미지 생성'],['이미지 편집','이미지 편집']]},
  {id:'writing',name:'문서 생성',icon:FileText,jobs:[['문서 초안 쓰기','문서 초안'],['글 다듬기·퇴고','퇴고'],['발표 자료 만들기','슬라이드'],['아이디어 정리','아이디어']]},
  {id:'automation',name:'자동화 생성',icon:Workflow,jobs:[['반복 업무 자동화','자동화'],['데이터 정리·분석','데이터 분석'],['고객 응대','고객']]},
  {id:'research',name:'리서치',icon:Globe,jobs:[['웹 리서치·출처 확인','출처 확인'],['논문·보고서 읽기','PDF'],['자료 요약','자료 요약'],['학습·노트','노트']]},
];
export const searchTopics:Topic[]=[
  ...homeFunctionTopics,
  {id:'coding',name:'코딩',icon:Code,jobs:[['코드 작성·리뷰','코드']]},
  {id:'video',name:'영상',icon:Clapperboard,jobs:[['영상 만들기','영상 생성'],['영상 편집','영상 편집']]},
  {id:'audio',name:'음성',icon:Mic,jobs:[['음성 만들기·더빙','음성 합성'],['받아쓰기·전사','전사']]},
  {id:'meeting',name:'회의·팀',icon:Users,jobs:[['회의 기록·요약','회의'],['팀 지식 정리','위키']]},
];
