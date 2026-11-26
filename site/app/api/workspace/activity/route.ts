import {authenticated,ApiError,failure,json} from '@/lib/http';
import {readWorkspaceActivity} from '@/lib/workspace-activity';

export const dynamic='force-dynamic';
export async function GET(request:Request){
  try{
    const user=await authenticated();
    const params=new URL(request.url).searchParams;
    const created=params.get('before'),id=params.get('id');
    if((created!==null||id!==null)&&(!created||created.length>40||Number.isNaN(Date.parse(created))||!id||id.length>100)){
      throw new ApiError(400,'활동 목록의 다음 페이지 주소를 확인해 주세요.');
    }
    return json(await readWorkspaceActivity(user.userId,created&&id?{created,id}:undefined));
  }catch(error){return failure(error);}
}
