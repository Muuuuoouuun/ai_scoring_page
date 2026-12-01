export const postKinds:Record<string,string>={
  review:'사용 후기',question:'질문',discussion:'토론·공유',feature:'기능 제안',reply:'답글',
};

export const feedKinds=[
  ['', '전체'], ['review', '회원 후기'], ['question', '질문·답변'],
  ['discussion', postKinds.discussion], ['feature', postKinds.feature],
] as const;

export function feedKind(value:unknown){
  return feedKinds.find(([id])=>id===value)?.[0]??'';
}
