import GlobalSearch from '@/components/GlobalSearch';
import {getSearchRecommendations} from '@/lib/search-recommendations';
import {searchTypeLabels,type SearchSnapshot} from '@/lib/global-search';
import {searchPublicContent} from '@/lib/public-content-search';
import {ApiError} from '@/lib/http';
import './search.css';

export const dynamic='force-dynamic';

type Param=string|string[]|undefined;
const first=(value:Param)=>Array.isArray(value)?value[0]||'':value||'';

export default async function Page({searchParams}:{searchParams:Promise<{q?:Param;type?:Param;topic?:Param;page?:Param}>}){
  const params=await searchParams;
  const query=first(params.q);
  const requestedType=first(params.type);
  const type=Object.hasOwn(searchTypeLabels,requestedType)?requestedType:'all';
  const [recommendations,initialSearch]=await Promise.all([
    getSearchRecommendations(),
    query.trim()?searchPublicContent(query,type).then(data=>({data})).catch((error):SearchSnapshot=>({
      error:error instanceof ApiError?error.message:'검색 결과를 불러오지 못했습니다. 다시 시도해주세요.',
    })):undefined,
  ]);
  const page=Number(first(params.page));
  return <main id="main" className="container page content-search">
    <GlobalSearch initialQuery={query} initialType={type} initialTopic={first(params.topic)} initialSearch={initialSearch}
      initialPage={Number.isSafeInteger(page)&&page>0?page:1} recommendations={recommendations}/>
  </main>;
}
