import {searchPublicContent} from '@/lib/public-content-search';
import {failure,json} from '@/lib/http';

export const dynamic='force-dynamic';

export async function GET(request:Request){
  try {
    const params=new URL(request.url).searchParams;
    return json(await searchPublicContent(params.get('q')||'',params.get('type')||'all'));
  } catch(error) {
    return failure(error);
  }
}
