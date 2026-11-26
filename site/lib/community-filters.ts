export const feedKinds=[
  ['', '전체'], ['review', '사용 후기'], ['question', '질문'],
  ['discussion', '정보·공유'], ['feature', '기능 제안'],
] as const;

export function feedKind(value:unknown){
  return feedKinds.find(([id])=>id===value)?.[0]??'';
}
