import GlobalSearch from '@/components/GlobalSearch';
import {getSearchRecommendations} from '@/lib/search-recommendations';
import './search.css';

export const dynamic='force-dynamic';

export default async function Page({searchParams}:{searchParams:Promise<{q?:string;type?:string;topic?:string;page?:string}>}){
  const [params,recommendations]=await Promise.all([searchParams,getSearchRecommendations()]);
  const page=Number(params.page);
  return <main id="main" className="container page content-search">
    <GlobalSearch initialQuery={params.q} initialType={params.type} initialTopic={params.topic}
      initialPage={Number.isSafeInteger(page)&&page>0?page:1} recommendations={recommendations}/>
  </main>;
}
