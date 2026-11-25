'use client';
import { useEffect, useState } from 'react';
import Link from './Link';
import { api } from './Provider';
import { findTool } from '@/lib/catalog';
import { CompareButton, ToolLogo } from './ToolUI';
import { rankByCount } from '@/lib/count-ranking';

type ParticipantCount = { tool_id: string; participants: number };

export default function Ranking() {
  const [items, setItems] = useState<ParticipantCount[]>([]);
  const [days, setDays] = useState('7');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api<{ ranking: ParticipantCount[] }>('/api/ranking?days=' + days)
      .then(data => { if (active) setItems(data.ranking); })
      .catch(cause => { if (active) setError(cause.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [days, revision]);

  const ranked = rankByCount(items.flatMap(row => {
    const tool = findTool(row.tool_id);
    return tool && row.participants > 0 ? [{ ...row, tool }] : [];
  }), item => item.participants);

  return (
    <section className="rank-community" aria-label="커뮤니티 후기 참여자 순위">
      <div className="rank-table-title">
        <h2>후기를 남긴 사람이 많은 도구</h2>
        <select aria-label="참여 랭킹 집계 기간" value={days} onChange={e => setDays(e.target.value)}>
          <option value="7">최근 7일</option><option value="30">최근 30일</option>
        </select>
      </div>
      <p className="rank-explainer">기간 내 공개 후기를 남긴 계정을 도구별로 한 번씩 셉니다. 참여자 수가 같으면 공동 순위입니다.</p>
      <span className="sr-only" role="status">{loading ? '집계 중입니다.' : error ? '집계하지 못했습니다.' : ranked.length + '개 도구 집계 완료'}</span>
      {loading ? <p className="rank-state">후기 참여자를 집계하고 있습니다.</p> : error ? (
        <div className="rank-state" role="alert"><p>{error}</p><button type="button" className="button secondary small" onClick={() => setRevision(v => v + 1)}>다시 시도</button></div>
      ) : ranked.length ? (
        <div className="rank-table-scroll" role="region" aria-label="후기 참여 랭킹 표" tabIndex={0}>
          <table className="rank-table"><thead><tr><th>순위</th><th>도구</th><th>참여자</th><th>비교</th></tr></thead>
            <tbody>{ranked.map(({ item, rank, tied }) => (
              <tr key={item.tool_id}><td>{tied ? '공동 ' : ''}{rank}</td><th scope="row"><Link className="rank-tool" href={'/tools/' + item.tool_id}><ToolLogo tool={item.tool} size={32}/>{item.tool.name}</Link></th><td>{item.participants}명</td><td><CompareButton compact tool={item.tool}/></td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="rank-state"><h3>최근 {days}일 동안 공개된 후기가 없습니다.</h3><Link href="/community?write=review" className="button secondary small">사용 후기 남기기</Link></div>}
    </section>
  );
}
