import {rows} from './db';

export type ActivityCursor={created:string;id:string};
export type WorkspaceActivityItem={
  id:string;kind:'post'|'reply';title:string;excerpt:string;date:string;href:string;
};
export type WorkspaceActivityPage={items:WorkspaceActivityItem[];next:ActivityCursor|null};

type ActivityRow={
  id:string;parent_id:string|null;title:string;parent_title:string|null;excerpt:string;created_at:string;
};
const pageSize=20;

export async function readWorkspaceActivity(owner:string,cursor?:ActivityCursor):Promise<WorkspaceActivityPage>{
  const bindings=cursor?[owner,cursor.created,cursor.id,pageSize+1]:[owner,pageSize+1];
  const records=await rows<ActivityRow>(`SELECT p.id,p.parent_id,p.title,p.created_at,substr(p.body,1,160) AS excerpt,
    original.title AS parent_title FROM posts p
    LEFT JOIN posts original ON original.id=p.parent_id AND original.status='published'
    WHERE p.user_id=? AND p.status='published' ${cursor?'AND (p.created_at,p.id)<(?,?)':''}
    ORDER BY p.created_at DESC,p.id DESC LIMIT ?`,...bindings);
  const page=records.slice(0,pageSize);
  const items=page.map((row):WorkspaceActivityItem=>{
    const reply=Boolean(row.parent_id);
    const thread=encodeURIComponent(row.parent_id||row.id);
    const id=encodeURIComponent(row.id);
    return {
      id:row.id,kind:reply?'reply':'post',title:reply?row.parent_title||'공개되지 않은 원글':row.title,
      excerpt:row.excerpt.replace(/\s+/g,' ').trim(),date:row.created_at,
      href:'/community/'+thread+(reply?'?reply='+id+'#reply-'+id:''),
    };
  });
  const last=page.at(-1);
  return {items,next:records.length>pageSize&&last?{created:last.created_at,id:last.id}:null};
}
