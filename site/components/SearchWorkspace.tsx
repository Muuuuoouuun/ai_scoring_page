import {ArrowUpRight, ChevronRight} from './Icons';
import Link from './Link';
import {workspaceHref, workspaceSection, workspaceSections, type WorkspaceTab} from './WorkspaceNavigation';

type Section = typeof workspaceSections[number];

const aliases:Partial<Record<WorkspaceTab,readonly string[]>> = {
  library: ['도구함', '내 도구'],
  saved: ['저장', '저장 목록', '북마크', '저장한 비교', '저장한 글'],
  activity: ['내 글', '내 후기', '내 댓글', '내 답글', '내가 쓴 글', '내가 쓴 후기', '내가 쓴 댓글', '내가 쓴 답글'],
  subscription: ['구독', '내 구독', '결제', '결제 내역'],
  savings: ['절약', '구독 절약'],
  cancellation: ['해지', '구독 해지 기록'],
  notifications: ['내 알림', '알림함'],
  settings: ['계정 설정', '알림 설정'],
};
const normalize = (text:string) => text.normalize('NFKC').toLowerCase().replace(/[\s·]+/g, '');

export function matchingWorkspaceSections(query:string):readonly Section[] {
  const term = normalize(query);
  if (!term) return [];
  const prefix = ['마이페이지', '내페이지', '내계정', 'mypage'].find(name => term.startsWith(name));
  const label = prefix ? term.slice(prefix.length) : term;
  if (!label) return workspaceSections;
  return workspaceSections.filter(section =>
    [section.label, ...(aliases[section.id] ?? [])].some(alias => normalize(alias) === label)
  );
}

const shortcuts = workspaceSections.filter(section => ['saved','activity','subscription'].includes(section.id));

export default function SearchWorkspace({sections, suggestedTab}:{sections?:readonly Section[];suggestedTab?:WorkspaceTab}) {
  const entries = sections ?? (suggestedTab ? [workspaceSection(suggestedTab)] : shortcuts);
  return <nav className="search-workspace" aria-label="마이페이지 바로가기">
    <h2>{suggestedTab==='library' ? '마이페이지' : <Link href="/my">마이페이지<ArrowUpRight size={15} aria-hidden="true"/></Link>}</h2>
    <ul>{entries.map(({id,label,icon:Icon}) => <li key={id}>
      <Link href={workspaceHref(id)} aria-label={label} aria-describedby={id==='activity'?'search-workspace-activity-hint':undefined}>
        <Icon size={17} aria-hidden="true"/><span>{label}{id==='activity'&&<small id="search-workspace-activity-hint">내가 쓴 글·댓글</small>}</span>
        <ChevronRight size={14} aria-hidden="true"/>
      </Link>
    </li>)}</ul>
  </nav>;
}
