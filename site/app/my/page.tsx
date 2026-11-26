import type {Metadata} from 'next';
import MyWorkspace from '@/components/MyWorkspace';
import './my.css';

export const metadata:Metadata={title:'마이페이지'};

export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){
  const {tab}=await searchParams;
  return <main className="container page workspace-page" id="main"><MyWorkspace initialTab={tab}/></main>;
}
