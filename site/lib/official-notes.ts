import entries from '@/data/tool-editorial.json';
import {findTool,type Feature} from './catalog';
export type OfficialUpdate={id:string;legacyAnchor?:string;title:string;summary:string;highlights:string[];publishedAt:string|null;checkedAt?:string;sourceUrl:string;audience:string;rollout:string;conditionSource?:{label:string;url:string}};
export type OfficialNotes={toolId:string;checkedAt:string;verification:'verified'|'partial'|'unavailable';overview:string;sources:{kind:'blog'|'changelog'|'docs';label:string;url:string}[];features:Feature[];updates:OfficialUpdate[];notes:string[]};
export function officialNotes(toolId:string){return (entries as OfficialNotes[]).find(entry=>entry.toolId===toolId);}

export function savedNewsTarget(toolId:string,title:string){
  const current=findTool(toolId)?.latestUpdate;
  if(!current)return toolId;
  const issue=current.title===title?current:officialNotes(toolId)?.updates.find(update=>update.title===title);
  return issue?.id?toolId+'#'+issue.id:toolId;
}
