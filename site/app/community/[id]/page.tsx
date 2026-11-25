import Community from '@/components/Community';
import {initialCommunity} from '@/lib/community-posts';

export const dynamic='force-dynamic';

export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{write?:string}>}){
  const [{id},{write}]=await Promise.all([params,searchParams]);
  const initialData=await initialCommunity({threadId:id});
  return <main className="container page reading-width" id="main">
    <Community key={id} threadId={id} write={write} initialData={initialData}/>
  </main>;
}
