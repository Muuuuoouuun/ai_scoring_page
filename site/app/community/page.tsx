import Community from '@/components/Community';
import {initialCommunity} from '@/lib/community-posts';
import {feedKind} from '@/lib/community-filters';

export const metadata = {title: '커뮤니티'};
export const dynamic = 'force-dynamic';

export default async function CommunityPage({searchParams}:{
  searchParams:Promise<{tool?:string;write?:string;topic?:string;kind?:string;sort?:string;reading?:string}>;
}) {
  const params=await searchParams;
  const {write,topic}=params;
  const tool=typeof params.tool==='string'?params.tool:'';
  const kind=feedKind(params.kind);
  const sort=params.sort==='popular'?'popular':'newest';
  const initialData=await initialCommunity({tool,kind,sort});
  return <main className="container community-page" id="main">
    <Community key={JSON.stringify([tool,kind,sort])} tool={tool} initialKind={kind} initialSort={sort} initialReading={typeof params.reading==='string'?params.reading:undefined} write={write} topicId={topic} initialData={initialData}/>
  </main>;
}
