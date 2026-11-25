import Community from '@/components/Community';
import {initialCommunity} from '@/lib/community-posts';

export const metadata = {title: '커뮤니티'};
export const dynamic = 'force-dynamic';

export default async function CommunityPage({searchParams}:{
  searchParams:Promise<{tool?:string;write?:string;topic?:string}>;
}) {
  const {tool,write,topic} = await searchParams;
  const initialData=await initialCommunity({tool});
  return <main className="container community-page" id="main">
    <Community key={tool} tool={tool} write={write} topicId={topic} initialData={initialData}/>
  </main>;
}
