import {Bookmark,BookOpen,CalendarDays,LayoutGrid,Newspaper,Scale} from 'lucide-react';

export const savedContentKinds={
  guide:{name:'가이드',icon:BookOpen},
  comparison:{name:'비교',icon:Scale},
  tool:{name:'도구',icon:LayoutGrid},
  event:{name:'행사',icon:CalendarDays},
  news:{name:'소식',icon:Newspaper},
} as const;

const unrecognized={name:'저장 항목',icon:Bookmark};

export function savedContentKind(type:unknown){
  return typeof type==='string'&&Object.hasOwn(savedContentKinds,type)
    ? savedContentKinds[type as keyof typeof savedContentKinds]
    : unrecognized;
}
