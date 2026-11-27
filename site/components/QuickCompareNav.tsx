'use client';

import {useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode} from 'react';
import {ArrowRight} from './Icons';
import Link from './Link';
import {searchTopics} from '@/lib/search-topics';
import './quick-compare-nav.css';

type Topic = {topic: string; task: string; label?: string; href: string};

export default function QuickCompareNav({topics, children}: {topics: Topic[]; children: ReactNode}) {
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
      Array.from(track!.children).forEach((card, i) => {
        const link = card.querySelector('a');
        if (link) link.tabIndex = !count || index === i ? 0 : -1;
      });
      setPosition(previous => previous.count === count && previous.index === index ? previous : {index, count});
    }

    function measure() {
      const width = track!.clientWidth;
      const max = track!.scrollWidth - width;
      const left = track!.getBoundingClientRect().left - track!.scrollLeft;
      const carousel = getComputedStyle(track!).scrollSnapType !== 'none';
      stops.current = carousel && max > 1 ? Array.from(track!.children, card => {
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
    track.scrollTo({left, behavior: 'instant'});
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
      <h2><Link className="paper-pair-heading" href="/compare">
        <span className="paper-pair-heading-wide">바로 비교하기</span>
        <span className="paper-pair-heading-compact">비교할 도구 선택</span>
        <span className="paper-pair-heading-link"><span>도구 선택</span><ArrowRight size={13} aria-hidden="true"/></span>
      </Link></h2>
      <div className="paper-pair-topics" role="group" aria-label="업무별 비교 탐색">
        {topics.map(({topic,task,label,href},i) => {
          const name=label ?? searchTopics.find(item=>item.id===topic)?.name ?? task;
          return position.count > 1
            ? <button key={href} type="button" aria-pressed={position.index === i} aria-controls={listId} onClick={() => go(i)}>{name}</button>
            : <Link key={href} href={href}>{name}</Link>;
        })}
      </div>
    </header>
    <ul ref={list} id={listId} onKeyDown={navigate}>{children}</ul>
  </>;
}
