import {searchCatalog} from '@/lib/catalog';
import {guides,events,updates,seoulDateFromTimestamp,eventDateRange,eventTimeZoneLabel} from '@/lib/content';
import {eventPhase,eventPhaseLabel} from '@/lib/event-phase';
import {workComparisons} from '@/lib/work-comparisons';
import {searchTypeLabels,type ContentResult,type ContentSearch,type SearchTool} from './global-search';
import {rows} from '@/lib/db';
import {ApiError} from './http';
const types=Object.keys(searchTypeLabels).filter(type=>type!=='all');
function toolMark({id,name,logo,logoNote}:SearchTool):SearchTool{return {id,name,logo,logoNote};}
export async function searchPublicContent(rawQuery:string,type:string):Promise<ContentSearch>{
 const q=rawQuery.trim();
 if(q.length>160||type!=='all'&&!types.includes(type))throw new ApiError(400,'검색 조건을 확인해주세요.');
 if(!q)return {results:[],counts:{},total:0,partial:false};
 const query=q.toLocaleLowerCase(),terms=query.split(/\s+/).filter(Boolean);
 const relevance=(title:string,body:string)=>{const t=title.toLocaleLowerCase(),text=(title+' '+body).toLocaleLowerCase();return t===query?40:t.includes(query)?20:terms.every(word=>text.includes(word))?5:0;};
 const results:ContentResult[]=searchCatalog(q).map(t=>({id:t.id,type:'tool',title:t.name,summary:t.summary,href:'/tools/'+t.id,meta:t.vendor,score:t.relevance,tools:[toolMark(t)]}));
 for(const pair of workComparisons){
  const score=relevance(pair.title,[pair.task,pair.id,...pair.keywords,'도구 비교'].join(' '));
  if(!score)continue;
  const focus=pair.focus?.terms.some(term=>query.includes(term))?pair.focus:undefined;
  const entry=focus?{href:pair.href+'&focus='+focus.key+'#'+focus.key,label:focus.label}:undefined;
  results.push({id:pair.id,type:'comparison',title:pair.title,summary:pair.summary,meta:pair.task,href:pair.href,score,tools:pair.tools.map(toolMark),entry});
 }
 for(const g of guides)results.push({id:g.id,type:'guide',title:g.title,summary:g.summary,href:'/guides/'+g.id,meta:'활용 가이드',score:relevance(g.title,[g.summary,g.goal,...g.steps].join(' '))});
 for(const n of updates)results.push({id:n.id,type:'news',title:n.title,summary:n.summary,href:'/news/'+n.id,meta:n.tool.name+' · '+(n.publishedAt||'게시일 미확인'),score:relevance(n.title,n.summary+' '+n.tool.name)});
 const now=Date.now();
 for(const e of events){
   const phase=eventPhase(e.startsAt,e.endsAt,now);
   const meta=[eventPhaseLabel(phase,e.schedulePrecision),eventDateRange(e),eventTimeZoneLabel(e)].join(' · ');
   results.push({id:e.id,type:'event',title:e.title,summary:e.summary,href:'/news?tab=events#'+e.id,meta,score:relevance(e.title,e.summary+' '+e.organizer+' '+e.location)});
 }
 let partial=false;
 try{
 const pattern='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
 const posts=await rows<{id:string;title:string;body:string;kind:string;updated_at:string}>("SELECT id,title,body,kind,updated_at FROM posts WHERE status='published' AND kind!='reply' AND (title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\') ORDER BY updated_at DESC LIMIT 60",pattern,pattern);
 for(const p of posts)results.push({id:p.id,type:'community',title:p.title,summary:p.body.slice(0,180),href:'/community/'+p.id,meta:'공개 경험 · '+seoulDateFromTimestamp(p.updated_at),score:relevance(p.title,p.body)});
 }catch{partial=true;}
 const found=results.filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title));
 const counts=Object.fromEntries(types.map(t=>[t,found.filter(r=>r.type===t).length]));
 return {results:found.filter(r=>type==='all'||r.type===type),counts,total:found.length,partial};
}
