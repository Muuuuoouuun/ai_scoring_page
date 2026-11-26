import type {MouseEvent} from 'react';
import {Folder,Bookmark,Wallet,Layers,CheckSquare,Bell,Settings,Lock,MessageSquare} from './Icons';
import Link from './Link';

export const workspaceSections=[
  {id:'library',label:'내 도구함',icon:Folder,description:'관심 있는 도구를 모으고 사용 목적과 메모를 남겨보세요.'},
  {id:'saved',label:'저장한 콘텐츠',icon:Bookmark,description:'저장해 둔 가이드, 비교표, 소식과 행사를 다시 열어보세요.'},
  {id:'activity',label:'내 활동',icon:MessageSquare,description:'커뮤니티에 남긴 글과 댓글을 원문에서 다시 확인하세요.'},
  {id:'subscription',label:'구독·결제',icon:Wallet,description:'서비스별 구독료와 결제 주기를 기록하고 다음 청구일을 확인하세요.'},
  {id:'savings',label:'절약 비교',icon:Layers,description:'내가 기록한 구독 조건으로 월 결제와 연 결제 비용을 비교하세요.'},
  {id:'cancellation',label:'해지 기록',icon:CheckSquare,description:'서비스별 해지 신청부터 확인, 이용 종료까지 진행 상황을 기록하세요.'},
  {id:'notifications',label:'알림',icon:Bell,description:'관심 있는 서비스의 변경 소식과 내 구독에 관한 알림을 확인하세요.'},
  {id:'settings',label:'설정',icon:Settings,description:'내 계정의 알림 수신 설정과 개인 데이터를 관리하세요.'},
] as const;

export type WorkspaceTab=typeof workspaceSections[number]['id'];
export function workspaceSection(tab?:string){
  return workspaceSections.find(item=>item.id===tab)??workspaceSections[0];
}
export function workspaceHref(tab:WorkspaceTab){
  return tab==='library'?'/my':'/my?tab='+tab;
}

export function WorkspaceNavigation({tab,onSelect}:{tab:WorkspaceTab;onSelect:(id:WorkspaceTab)=>void}){
  function select(e:MouseEvent<HTMLAnchorElement>,id:WorkspaceTab){
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    onSelect(id);
  }
  return <nav className="my-nav" aria-label="개인 관리 메뉴">
    {workspaceSections.map(({id,label,icon:Icon})=><Link key={id} href={workspaceHref(id)}
      aria-current={tab===id?'page':undefined} onClick={e=>select(e,id)}>
      <Icon size={17} aria-hidden="true"/>{label}
    </Link>)}
    <span className="private-label"><Lock size={14} aria-hidden="true"/>나만 볼 수 있는 공간</span>
  </nav>;
}
