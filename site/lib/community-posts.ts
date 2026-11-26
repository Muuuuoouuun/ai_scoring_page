import {getChatGPTUser} from '@/app/chatgpt-auth';
import {rows} from './db';
import {sanitizeRatings,type Ratings} from './scoring';

export type Post={
  id:string; kind:string; tool_id:string|null; parent_id:string|null;
  title:string; body:string; author:string; task:string|null; plan:string|null;
  used_at:string|null; affiliation:string; ratings:Ratings|null; status:string;
  created_at:string; updated_at:string; editorial:boolean; mine:boolean; helpful:number; replies:number;
};
export type CommunitySnapshot={posts:Post[];parent:Post|null};
type PostQuery={tool?:string|null;kind?:string|null;parent?:string|null;id?:string|null;reply?:string|null;sort?:string|null};
type PostRow=Omit<Post,'editorial'|'mine'|'ratings'>&{editorial:number;mine:number;ratings:string|null};

export async function readCommunityPosts(
  {tool,kind,parent,id,reply,sort}:PostQuery,
  viewerId?:string,
  {membersOnly=false,limit=100}:{membersOnly?:boolean;limit?:number}={},
){
  const conditions=["p.status='published'"];
  const bindings:(string|null|number)[]=[viewerId??null];
  if(membersOnly)conditions.push("p.user_id<>'ais:editorial'");
  if(id){
    conditions.push('p.id=?');
    bindings.push(id);
  }else{
    conditions.push(parent?'p.parent_id=?':'p.parent_id IS NULL');
    if(parent)bindings.push(parent);
    if(tool){conditions.push('p.tool_id=?');bindings.push(tool);}
    if(kind){conditions.push('p.kind=?');bindings.push(kind);}
  }
  let order=!parent&&sort==='popular'?'helpful DESC, ':'';
  if(parent&&!id&&reply){
    // Keep a linked reply in the bounded thread window even after newer replies arrive.
    order='(p.id=?) DESC, ';
    bindings.push(reply);
  }
  const query=`SELECT
    p.id, p.author, p.kind, p.tool_id, p.parent_id, p.title, p.body, p.task, p.plan, p.used_at,
    p.affiliation, p.ratings, p.status, p.created_at, p.updated_at,
    (p.user_id='ais:editorial') AS editorial, CASE WHEN p.user_id=? THEN 1 ELSE 0 END AS mine,
    (SELECT COUNT(*) FROM reactions r WHERE r.post_id=p.id) AS helpful,
    (SELECT COUNT(*) FROM posts c WHERE c.parent_id=p.id AND c.status='published') AS replies
    FROM posts p WHERE ${conditions.join(' AND ')}
    ORDER BY ${order}p.created_at DESC, p.id DESC LIMIT ?`;
  const ordered=parent&&!id?`SELECT * FROM (${query}) ORDER BY created_at ASC,id ASC`:query;
  const result=await rows<PostRow>(ordered,...bindings,limit);
  return result.map(({mine,editorial,ratings,...post}):Post=>({
    ...post,mine:Boolean(mine),editorial:Boolean(editorial),ratings:ratings?sanitizeRatings(ratings):null,
  }));
}

export async function initialCommunity({tool,kind,sort,threadId,reply}:{tool?:string;kind?:string;sort?:string;threadId?:string;reply?:string}):Promise<CommunitySnapshot|null>{
  try{
    const viewer=(await getChatGPTUser())?.userId;
    if(!threadId)return {posts:await readCommunityPosts({tool,kind,sort},viewer),parent:null};
    const [replies,original]=await Promise.all([
      readCommunityPosts({parent:threadId,reply},viewer),
      readCommunityPosts({id:threadId},viewer),
    ]);
    return {posts:replies,parent:original[0]??null};
  }catch{
    // A failed server read lets the mounted client retry the same API query.
    return null;
  }
}
