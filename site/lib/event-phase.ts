export type EventPhase='upcoming'|'live'|'ended';

export function eventPhase(startsAt:string,endsAt:string,now:number):EventPhase{
 if(now<Date.parse(startsAt))return 'upcoming';
 if(now<Date.parse(endsAt))return 'live';
 return 'ended';
}

export function eventPhaseLabel(phase:EventPhase, precision?:'day'|'time'){
 if(phase==='live')return precision==='day'?'개최 기간':'진행 중';
 return phase==='upcoming'?'예정':'종료';
}
