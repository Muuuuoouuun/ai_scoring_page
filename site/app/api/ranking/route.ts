import {catalog} from '@/lib/catalog';
import {rows} from '@/lib/db';
import {json,failure} from '@/lib/http';

const serviceIds=JSON.stringify(catalog.filter(tool=>tool.kind==='ai-app'||tool.kind==='saas').map(tool=>tool.id));

export async function GET(request:Request){
  try{
    const query=new URL(request.url).searchParams;
    const days=query.get('days')==='30'?30:7;
    const task=query.get('task')||'';
    const servicesOnly=query.get('scope')==='services';
    const since=new Date(Date.now()-days*86400000).toISOString();
    const ranking=await rows<{tool_id:string;participants:number}>(`
      SELECT tool_id, COUNT(DISTINCT user_id) AS participants
      FROM posts
      WHERE kind='review' AND status='published' AND created_at>=? AND (?='' OR task=?)
      ${servicesOnly?'AND tool_id IN (SELECT value FROM json_each(?))':''}
      GROUP BY tool_id ORDER BY participants DESC, tool_id LIMIT 30
    `,since,task,task,...(servicesOnly?[serviceIds]:[]));
    return json({ranking,days});
  }catch(error){return failure(error);}
}
