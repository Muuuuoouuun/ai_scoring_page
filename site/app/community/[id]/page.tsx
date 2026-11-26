import Community from '@/components/Community';
import {initialCommunity} from '@/lib/community-posts';

export const dynamic='force-dynamic';

export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{write?:string;reply?:string}>}){
  const [{id},{write,reply}]=await Promise.all([params,searchParams]);
  const initialData=await initialCommunity({threadId:id,reply});
  return <main className="container page reading-width" id="main">
    <Community key={id+'-'+(reply||'')} threadId={id} replyId={reply} write={write} initialData={initialData}/>
  </main>;
}
