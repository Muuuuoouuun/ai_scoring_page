import GlobalSearch from '@/components/GlobalSearch';
import {getSearchRecommendations} from '@/lib/search-recommendations';
import './search.css';

export const dynamic='force-dynamic';

export default async function Page({searchParams}:{searchParams:Promise<{q?:string;type?:string;topic?:string}>}){
  const [params,recommendations]=await Promise.all([searchParams,getSearchRecommendations()]);
  return <main id="main" className="container page content-search">
    <GlobalSearch initialQuery={params.q} initialType={params.type} initialTopic={params.topic} recommendations={recommendations}/>
  </main>;
}
