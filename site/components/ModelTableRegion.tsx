'use client';

import {useEffect, useRef, type ReactNode} from 'react';
import {enableModelTableReturn} from '@/lib/search-comparison-return';

export default function ModelTableRegion({children}:{children:ReactNode}) {
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (region.current) return enableModelTableReturn(region.current);
  }, []);

  return <div ref={region} className="rank-table-scroll" role="region" aria-label="모델별 지표 비교표" tabIndex={0}>{children}</div>;
}
