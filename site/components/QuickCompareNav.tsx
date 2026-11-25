'use client';

import {useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode} from 'react';
import {ArrowRight, ChevronLeft, ChevronRight} from './Icons';
import Link from './Link';
import './quick-compare-nav.css';

export default function QuickCompareNav({children}: {children: ReactNode}) {
  const list = useRef<HTMLUListElement>(null);
  const stops = useRef<number[]>([]);
  const listId = useId();
  const [position, setPosition] = useState({index: 0, count: 0});

  useEffect(() => {
    const track = list.current;
    if (!track) return;

    function updatePosition() {
      const count = stops.current.length;
      const offset = track!.scrollLeft;
      const index = stops.current.reduce((nearest, stop, i, all) =>
        Math.abs(stop - offset) < Math.abs(all[nearest] - offset) ? i : nearest, 0);
      setPosition(previous => previous.count === count && previous.index === index ? previous : {index, count});
    }

    function measure() {
      const width = track!.clientWidth;
      const max = track!.scrollWidth - width;
      const left = track!.getBoundingClientRect().left - track!.scrollLeft;
      stops.current = max > 1 ? Array.from(track!.children, card => {
        const rect = card.getBoundingClientRect();
        return Math.max(0, Math.min(max, rect.left - left + (rect.width - width) / 2));
      }) : [];
      updatePosition();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    for (const card of track.children) observer.observe(card);
    track.addEventListener('scroll', updatePosition, {passive: true});
    measure();
    return () => {
      observer.disconnect();
      track.removeEventListener('scroll', updatePosition);
    };
  }, []);

  function go(index: number, focusCard = false) {
    const track = list.current;
    const left = stops.current[index];
    if (!track || left === undefined) return;
    if (focusCard) track.children[index]?.querySelector('a')?.focus({preventScroll: true});
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({left, behavior: reduced ? 'instant' : 'smooth'});
  }

  function navigate(event: KeyboardEvent<HTMLUListElement>) {
    if (!position.count || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const cards = Array.from(event.currentTarget.children);
    const focused = cards.findIndex(card => card.contains(event.target as Node));
    const index = focused >= 0 ? focused : position.index;
    const targets: Record<string, number> = {
      ArrowLeft: Math.max(0, index - 1), ArrowRight: Math.min(cards.length - 1, index + 1),
      Home: 0, End: cards.length - 1,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    go(targets[event.key], true);
  }

  return <>
    <header>
      <h2>바로 비교하기</h2>
      {position.count > 1 && <div className="paper-pairs-nav" role="group" aria-label="업무별 비교 탐색">
        <button type="button" aria-label="이전 업무" aria-controls={listId}
          aria-disabled={position.index === 0} onClick={() => go(position.index - 1)}><ChevronLeft size={16} aria-hidden="true"/></button>
        <span role="status" aria-atomic="true"><span className="sr-only">현재 업무 </span>{position.index + 1}<i aria-hidden="true">/</i><span className="sr-only">, 전체 </span>{position.count}</span>
        <button type="button" aria-label="다음 업무" aria-controls={listId}
          aria-disabled={position.index === position.count - 1} onClick={() => go(position.index + 1)}><ChevronRight size={16} aria-hidden="true"/></button>
      </div>}
      <Link className="paper-link" href="/compare">도구 선택 <ArrowRight size={13} aria-hidden="true"/></Link>
    </header>
    <ul ref={list} id={listId} onKeyDown={navigate}>{children}</ul>
  </>;
}
