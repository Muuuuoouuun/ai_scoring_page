import guideData from '@/data/guides.json';
import eventData from '@/data/events.json';
import {catalog} from './catalog';
export type Guide={id:string;title:string;toolIds:string[];category:string;summary:string;goal:string;requirements:string[];steps:string[];pitfalls:string[];sampleInput:string;checks:string[];recovery:string[];sourceUrls:string[];checkedAt:string;executionCheck?:{performedAt:string;method:'agent-ui';inputRows:number;results:string[]}};
export type Event={id:string;title:string;organizer:string;toolIds:string[];type:string;date:string;endDate?:string;schedulePrecision?:'day'|'time';registrationStatus?:string;startTime:string;endTime:string;timeZone:string;startsAt:string;endsAt:string;location:string;url:string;cost:string;eligibility:string;summary:string;sourceUrls:string[];checkedAt:string};
export const guides=guideData as unknown as Guide[];
export const events=eventData as Event[];
export const updates=catalog.filter(t=>t.latestUpdate).map(t=>({...t.latestUpdate,sourcePublisher:t.latestUpdate.sourcePublisher || t.vendor,id:t.id,tool:t})).sort((a,b)=>(b.publishedAt||'').localeCompare(a.publishedAt||''));
export const dateLabel=(date?:string|null)=>date?date.slice(0,10).replaceAll('-','. '):'게시일 미확인';

export function eventDateRange(event:Pick<Event,'date'|'endDate'>){
  const start=dateLabel(event.date);
  if(!event.endDate || event.endDate===event.date)return start;
  return start+' – '+dateLabel(event.endDate);
}

export function eventTimeZoneLabel({timeZone,startsAt}:Pick<Event,'timeZone'|'startsAt'>){
  const format=new Intl.DateTimeFormat('ko-KR',{timeZone,timeZoneName:'longGeneric'});
  return format.formatToParts(new Date(startsAt)).find(part=>part.type==='timeZoneName')?.value ?? timeZone;
}

const seoulCalendarDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});
export function seoulDateFromTimestamp(value:string){
  const instant=new Date(value);
  return Number.isFinite(instant.getTime())?seoulCalendarDate.format(instant):value.slice(0,10);
}
export function timestampDateLabel(value?:string|null){
  return dateLabel(value&&seoulDateFromTimestamp(value));
}
