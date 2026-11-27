import {waitUntil} from 'cloudflare:workers';
import {syncBatch} from '@/lib/source-sync';
import type { Metadata } from "next";
import "./globals.css";
import "@/components/paper-shell.css";
import "@/components/home-polish.css";
import {getChatGPTUser} from './chatgpt-auth';
import {Provider} from '@/components/Provider';
import {HeaderPreferredGenres} from '@/components/PreferredGenres';
import {Header,Footer,CompareDock} from '@/components/Shell';
import PerformanceDiagnostics from '@/components/PerformanceDiagnostics';

export const metadata: Metadata = {
  title: {default:'AIs — AI·SaaS 탐색과 활용',template:'%s | AIs'},
  description: "AI·SaaS·모델의 기능과 업데이트를 공식 출처로 확인하고 비교하세요. 사용자 경험과 개인 도구·구독 관리까지.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user=await getChatGPTUser();
  const draftOwner=user?await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ais/community-draft/'+user.userId)):null;
  const viewer=user&&draftOwner?{name:user.fullName||'회원',draftOwner:Array.from(new Uint8Array(draftOwner),byte=>byte.toString(16).padStart(2,'0')).join('')}:null;
  waitUntil(syncBatch().catch(e=>console.error('Source sync failed',e.message)));
  return (
    <html lang="ko">
      <body><Provider user={viewer}><Header/><HeaderPreferredGenres/>{children}<Footer/><CompareDock/><PerformanceDiagnostics/></Provider></body>
    </html>
  );
}
