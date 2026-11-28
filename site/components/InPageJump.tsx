'use client';

import {useEffect, useRef, type ReactNode} from 'react';

export default function InPageJump({href, className, 'aria-label':label, children}:{
  href: `#${string}`;
  className?: string;
  'aria-label'?: string;
  children: ReactNode;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  const origin = useRef<{url:string; top:number; left:number} | null>(null);

  useEffect(() => {
    function followFragment(event: HashChangeEvent) {
      const anchor = link.current;
      const start = origin.current;
      if (!anchor || !start || !anchor.getClientRects().length) return;
      if (event.oldURL === anchor.href && event.newURL === start.url) {
        anchor.focus({preventScroll:true});
        // WebKit can apply pending fragment scrolling after hashchange, before the next paint.
        requestAnimationFrame(() => {
          if (location.href === start.url && document.activeElement === anchor) {
            window.scrollTo({top:start.top, left:start.left, behavior:'instant'});
          }
        });
      } else if (event.oldURL === start.url && event.newURL === anchor.href &&
        (document.activeElement === anchor || document.activeElement === document.body)) {
        document.querySelector<HTMLElement>(':target')?.focus({preventScroll:true});
      }
    }
    window.addEventListener('hashchange', followFragment);
    return () => window.removeEventListener('hashchange', followFragment);
  }, []);

  return <a ref={link} className={className} href={href} aria-label={label} onClick={event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    origin.current = {url:location.href, top:window.scrollY, left:window.scrollX};
  }}>{children}</a>;
}
