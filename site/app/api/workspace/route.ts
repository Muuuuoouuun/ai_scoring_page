import {mutateSettings} from '@/lib/workspace-settings';
import { z } from 'zod';
import {hydrateHistories} from '@/lib/contract-history';
import {mutateBilling} from '@/lib/workspace-billing';
import { authenticated,input,json,failure,ApiError } from '@/lib/http';
import { rows,one,db,id,now } from '@/lib/db';
import { recordInput,recordSchemas } from '@/lib/validation';
import {findTool,type Tool} from '@/lib/catalog';
import {officialNotes,savedNewsTarget} from '@/lib/official-notes';
import {comparisonBookmarkKey,savedComparisonOrder} from '@/lib/saved-comparison';
import {supportedComparisonFocus} from '@/lib/comparison-features';
export const dynamic='force-dynamic';
function checkedComparisonKey(target:string,focus?:string|null){
  const ids=target.split(',');
  if(ids.length<2||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>!/^[a-z0-9-]+$/.test(id)))throw new ApiError(400,'비교할 도구를 확인해주세요.');
  if(focus!=null){
    const tools=ids.map(findTool).filter((tool):tool is Tool=>Boolean(tool));
    if(tools.length!==ids.length||!supportedComparisonFocus(tools,focus))throw new ApiError(400,'이 비교표에 해당 업무가 없습니다.');
  }
  return comparisonBookmarkKey(target,focus??undefined);
}
export async function GET(request?:Request){
  try{
    const user=await authenticated();
    const query=request?new URL(request.url).searchParams:null;
    const news=query?.get('news')??null;
    if(news!==null){
      const issueId=query?.get('issue');
      const current=findTool(news)?.latestUpdate;
      const issue=issueId&&current&&(current.id===issueId?current:officialNotes(news)?.updates.find(item=>item.id===issueId));
      if(!issue)throw new ApiError(400,'소식의 기사를 확인해주세요.');
      const key='news:'+news;
      const row=await one(`SELECT 1 FROM private_records WHERE user_id=? AND kind='saved'
        AND json_extract(payload,'$.type')='news'
        AND (target=? OR (target=? AND json_extract(payload,'$.title')=?)) LIMIT 1`,
        user.userId,key+'#'+issue.id,key,issue.title);
      return json({saved:Boolean(row)});
    }
    const comparison=query?.get('comparison')??null;
    if(comparison!==null){
      if(!comparison||comparison.length>1000)throw new ApiError(400,'비교할 도구를 확인해주세요.');
      if(query!.getAll('focus').length>1)throw new ApiError(400,'비교할 업무를 하나만 선택해주세요.');
      const row=await one("SELECT 1 FROM private_records WHERE user_id=? AND kind='saved' AND target=?",user.userId,checkedComparisonKey(comparison,query?.get('focus')));
      return json({saved:Boolean(row)});
    }
    const records=await rows<{id:string;kind:string;target:string|null;payload:string;created_at:string;updated_at:string}>("SELECT id,kind,target,payload,created_at,updated_at FROM private_records WHERE user_id=? AND kind!='billing_terms' ORDER BY updated_at DESC LIMIT 2000",user.userId);
    const parsed=records.map(record=>{
      const payload=JSON.parse(record.payload);
      if(record.kind==='saved'&&payload.type==='comparison'&&typeof payload.target==='string'&&typeof payload.title==='string'){
        payload.target=savedComparisonOrder(payload.target,payload.title,id=>findTool(id)?.name);
      }
      if(record.kind==='saved'&&payload.type==='news'&&typeof payload.target==='string'&&typeof payload.title==='string'){
        payload.target=savedNewsTarget(payload.target,payload.title);
      }
      return {...record,payload};
    });
    return json({records:await hydrateHistories(user.userId,parsed)});
  }catch(error){return failure(error);}
}
export async function POST(request:Request){try{
  const u=await authenticated(),data=await input(request,recordInput),stamp=now();
  if(data.kind==='settings')return json(await mutateSettings(u,data));
  if(['subscription','payment','cancellation'].includes(data.kind))return json(await mutateBilling(u.userId,data));
  if(data.action==='delete'){
    if(!data.id)throw new ApiError(400,'삭제할 기록이 없습니다.');
    if(data.kind==='collection'){
      const linked=await one<{count:number}>("SELECT COUNT(*) count FROM private_records WHERE user_id=? AND kind='library' AND json_extract(payload,'$.collection')=?",u.userId,data.id);
      if((linked?.count??0)>0)throw new ApiError(409,'도구의 모음을 먼저 변경하거나 해제해주세요.');
    }
    const result=await db().prepare('DELETE FROM private_records WHERE id=? AND user_id=? AND kind=?').bind(data.id,u.userId,data.kind).run();
    if(!result.meta.changes)throw new ApiError(404,'기록을 찾을 수 없습니다.');
    return json({deleted:true});
  }
  const validated=recordSchemas[data.kind].safeParse(data.payload);
  if(!validated.success)throw new ApiError(400,validated.error.issues[0]?.message||'입력을 확인해주세요.');
  const payload=validated.data;
  if('focus' in payload&&payload.focus&&payload.type!=='comparison')throw new ApiError(400,'비교표에 사용할 업무를 확인해주세요.');
  if(data.kind==='library'&&'collection' in payload&&payload.collection){
    if(!await one("SELECT id FROM private_records WHERE id=? AND user_id=? AND kind='collection'",payload.collection,u.userId))throw new ApiError(400,'모음을 확인해주세요.');
  }
  let target=data.target??null;
  if(data.kind==='saved'&&'type' in payload&&(payload.type==='comparison'||payload.type==='news')){
    if(payload.type==='comparison'){
      if(data.id){
        // Editing notes keeps the original comparison even when an older editor omits its focus.
        const saved=await one<{payload:string}>("SELECT payload FROM private_records WHERE user_id=? AND kind='saved' AND id=?",u.userId,data.id);
        if(!saved)throw new ApiError(404,'기록을 찾을 수 없습니다.');
        const original=JSON.parse(saved.payload);
        if(original.type!=='comparison')throw new ApiError(400,'비교표 기록을 확인해주세요.');
        payload.target=savedComparisonOrder(original.target,original.title,id=>findTool(id)?.name);
        payload.focus=original.focus;
      }
      target=checkedComparisonKey(payload.target,payload.focus);
    }
    else if(!data.id){
      const issue=savedNewsTarget(payload.target,payload.title);
      if(issue!==payload.target){
        // A bookmark created before news was keyed by announcement keeps its existing notes.
        const legacyKey='news:'+payload.target;
        const legacy=await one("SELECT id FROM private_records WHERE user_id=? AND kind='saved' AND target=? AND json_extract(payload,'$.title')=?",u.userId,legacyKey,payload.title);
        target=legacy?legacyKey:'news:'+issue;
        payload.target=issue;
      }
    }
    if(data.ifAbsent&&!data.id&&target){
      const recordId=id();
      const result=await db().prepare("INSERT INTO private_records(id,user_id,kind,target,payload,created_at,updated_at) VALUES(?,?,'saved',?,?,?,?) ON CONFLICT(user_id,kind,target) DO NOTHING")
        .bind(recordId,u.userId,target,JSON.stringify(payload),stamp,stamp).run();
      if(result.meta.changes)return json({record:{id:recordId,kind:'saved',target,payload,updated_at:stamp}});
      const existing=await one<{id:string;kind:string;target:string;payload:string;updated_at:string}>("SELECT id,kind,target,payload,updated_at FROM private_records WHERE user_id=? AND kind='saved' AND target=?",u.userId,target);
      if(!existing)throw new ApiError(409,'저장한 콘텐츠가 변경됐습니다. 다시 확인해주세요.');
      return json({record:{...existing,payload:JSON.parse(existing.payload)},alreadyExists:true});
    }
  }
  if(data.kind==='library'&&'toolId' in payload){
    const selected=payload.toolId??data.target??'';
    if(selected&&!findTool(selected))throw new ApiError(400,'등록된 서비스를 선택하거나 직접 입력으로 바꿔주세요.');
    payload.toolId=selected;
    target=selected||null;
  }else if(data.kind==='library'){
    if(target&&!findTool(target))throw new ApiError(400,'등록된 서비스를 확인해주세요.');
    Object.assign(payload,{toolId:target||''});
  }
  let recordId=data.id;
  if(recordId){const owned=await one('SELECT id FROM private_records WHERE id=? AND user_id=? AND kind=?',recordId,u.userId,data.kind);if(!owned)throw new ApiError(404,'기록을 찾을 수 없습니다.');}
  if(data.kind==='library'&&target){
    const existing=await one<{id:string}>('SELECT id FROM private_records WHERE user_id=? AND kind=? AND target=?',u.userId,data.kind,target);
    if(existing&&existing.id!==recordId&&(recordId||!data.ifAbsent))throw new ApiError(409,'이미 내 도구함에 연결된 서비스입니다. 기존 기록에서 수정해주세요.');
  }
  if(!recordId&&target&&(data.kind!=='library'||data.ifAbsent)){const existing=await one<{id:string}>('SELECT id FROM private_records WHERE user_id=? AND kind=? AND target=?',u.userId,data.kind,target);recordId=existing?.id;}
  if(recordId&&data.ifAbsent){const existing=await one<{id:string;kind:string;target:string|null;payload:string;updated_at:string}>('SELECT id,kind,target,payload,updated_at FROM private_records WHERE id=? AND user_id=?',recordId,u.userId);return json({record:{...existing,payload:JSON.parse(existing!.payload)},alreadyExists:true});}
  const statements=[];
  if(recordId)statements.push(data.kind==='library'?db().prepare('UPDATE private_records SET payload=?,target=?,updated_at=? WHERE id=? AND user_id=? AND kind=?').bind(JSON.stringify(payload),target,stamp,recordId,u.userId,data.kind):db().prepare('UPDATE private_records SET payload=?,updated_at=? WHERE id=? AND user_id=? AND kind=?').bind(JSON.stringify(payload),stamp,recordId,u.userId,data.kind));
  else{recordId=id();statements.push(db().prepare('INSERT INTO private_records(id,user_id,kind,target,payload,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').bind(recordId,u.userId,data.kind,target,JSON.stringify(payload),stamp,stamp));}
  try{await db().batch(statements);}catch(e){if((e as Error).message.includes('UNIQUE')&&data.kind==='library')throw new ApiError(409,'이미 내 도구함에 연결된 서비스입니다. 새로 불러온 뒤 확인해주세요.');if((e as Error).message.includes('UNIQUE')&&data.kind==='payment')throw new ApiError(409,'같은 청구에 연결된 결제가 이미 있습니다. 새로 불러온 뒤 확인해주세요.');throw e;}
  return json({record:{id:recordId,kind:data.kind,target,payload,updated_at:stamp}});
}catch(e){return failure(e);}}
export async function DELETE(request:Request){try{const u=await authenticated();await input(request,z.object({confirmation:z.literal('내 기록 삭제')}));const d=db();await d.batch([
  d.prepare('DELETE FROM reactions WHERE post_id IN (SELECT id FROM posts WHERE user_id=?) OR user_id=?').bind(u.userId,u.userId),
  d.prepare('DELETE FROM reports WHERE user_id=?').bind(u.userId),
  d.prepare("UPDATE posts SET user_id='deleted',author='탈퇴한 작성자',title='삭제된 글',body='',task='',plan='',used_at=NULL,affiliation='none',ratings=NULL,status='deleted' WHERE user_id=?").bind(u.userId),
  d.prepare('DELETE FROM private_records WHERE user_id=?').bind(u.userId),
  d.prepare('DELETE FROM email_outbox WHERE user_id=?').bind(u.userId),
  d.prepare('DELETE FROM email_deliveries WHERE user_id=?').bind(u.userId),
  d.prepare('DELETE FROM email_dispatch_state WHERE user_id=?').bind(u.userId),
  d.prepare('DELETE FROM notification_cards WHERE user_id=?').bind(u.userId),
  d.prepare('DELETE FROM notifications WHERE user_id=?').bind(u.userId),
  d.prepare('DELETE FROM feedback_sessions WHERE user_id=?').bind(u.userId),
]);return json({deleted:true});}catch(e){return failure(e);}}
