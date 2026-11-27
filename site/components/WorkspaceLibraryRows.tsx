import {Fragment, type ReactNode} from 'react';
import {findTool} from '@/lib/catalog';
import Link from './Link';
import {ArrowRight, ArrowUpRight, Folder, LayoutGrid, Plus} from './Icons';
import {ToolLogo} from './ToolUI';
import {statusLabels, type PrivateRecord} from './RecordForm';
import {matchingTextRanges} from './workspace-library-search';

type RowProps = {record: PrivateRecord; terms: readonly string[]; actions: ReactNode};

function MatchedText({text, terms}: {text: string; terms: readonly string[]}) {
  if (!terms.length || !text) return text;
  const ranges = matchingTextRanges(text, terms);
  let cursor = 0;
  const fragments = ranges.map(({start, end}) => {
    const prefix = text.slice(cursor, start);
    cursor = end;
    return <Fragment key={start}>{prefix}<mark>{text.slice(start, end)}</mark></Fragment>;
  });
  return <>{fragments}{text.slice(cursor)}</>;
}

function savedWebsite(value: unknown) {
  if (typeof value !== 'string') return;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch { /* Older records can contain an incomplete address. */ }
}

export function LibraryToolRow({record, collection, terms, actions}: RowProps & {collection?: PrivateRecord}) {
  const {payload} = record;
  const tool = findTool(payload.toolId);
  const name = <MatchedText text={payload.name} terms={terms}/>;
  const external = tool ? undefined : savedWebsite(payload.url);
  const collectionName = collection?.payload.name || (payload.collection ? '삭제된 모음' : '');
  const description = collection?.payload.description;
  const showDescription = terms.length > 0 && description && matchingTextRanges(description, terms).length > 0;
  return <article className="record-row library-record">
    {tool ? <ToolLogo tool={tool} size={44}/> : <span className="library-symbol"><LayoutGrid size={19} aria-hidden="true"/></span>}
    <div className="library-intro">
      <h3 id={'workspace-entry-'+record.id} tabIndex={-1}>{tool ? <Link href={'/tools/'+tool.id}>{name}<ArrowRight size={13} aria-hidden="true"/></Link>
        : external ? <a href={external} target="_blank" rel="noreferrer">{name}<ArrowUpRight size={13} aria-hidden="true"/></a> : <span>{name}</span>}
        <span className={'badge '+(payload.status === 'using' ? 'green' : 'gray')}>{statusLabels[payload.status]}</span>
      </h3>
      {payload.purpose && <p className="library-purpose"><MatchedText text={payload.purpose} terms={terms}/></p>}
    </div>
    {(payload.note || payload.plan || collectionName) && <dl className="library-details">
      {payload.note && <div className="library-memo"><dt>메모</dt><dd><MatchedText text={payload.note} terms={terms}/></dd></div>}
      {payload.plan && <div><dt>요금제</dt><dd><MatchedText text={payload.plan} terms={terms}/></dd></div>}
      {collectionName && <div><dt>모음</dt><dd><MatchedText text={collectionName} terms={terms}/></dd></div>}
      {showDescription && <div className="library-memo"><dt>모음 설명</dt><dd><MatchedText text={description} terms={terms}/></dd></div>}
    </dl>}
    {actions}
  </article>;
}

export function LibraryCollectionRow({record, members, terms, actions, onOpen, onAdd}: RowProps & {
  members: PrivateRecord[]; onOpen: (collectionId: string) => void; onAdd: (collectionId: string) => void;
}) {
  const names = members.slice(0, 3).map(member => member.payload.name).join(' · ');
  const name = <MatchedText text={record.payload.name} terms={terms}/>;
  return <div className="record-row library-record library-collection">
    <span className="library-symbol"><Folder size={21} aria-hidden="true"/></span>
    <div className="library-intro">
      <h3 id={'workspace-entry-'+record.id} tabIndex={-1}>{members.length ? <button type="button" className="library-group-open"
        aria-label={record.payload.name+'에 담긴 도구 보기'} onClick={()=>onOpen(record.id)}>
        {name}<ArrowRight size={13} aria-hidden="true"/></button> : <span>{name}</span>}</h3>
      {record.payload.description && <p className="library-purpose"><MatchedText text={record.payload.description} terms={terms}/></p>}
    </div>
    <div className="library-details library-members">
      <span className="library-member-summary">
        <span>도구 {members.length}개</span>
        {names && <span>{names}{members.length > 3 && ' 외 '+(members.length - 3)+'개'}</span>}
      </span>
      <button type="button" className="library-collection-add" aria-label={record.payload.name+'에 도구 추가'}
        onClick={()=>onAdd(record.id)}><Plus size={14} aria-hidden="true"/>도구 추가</button>
    </div>
    {actions}
  </div>;
}
