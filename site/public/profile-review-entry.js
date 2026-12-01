// The related-discussions link is usable before the review component hydrates.
(() => {
  const script = document.currentScript;
  const section = script?.parentElement;
  if (!section || !window.navigation?.currentEntry) return;
  const owner = script.dataset.owner || null;
  const saved = window.history.state?.aisProfileReviewReturn;
  const pendingInput = new AbortController();
  let readerMoved = false;
  if (saved && saved.owner === owner) {
    const cancel = () => { readerMoved = true; pendingInput.abort(); };
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
      window.addEventListener(type, cancel, { capture: true, passive: true, signal: pendingInput.signal });
    }
  }

  function remember(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target?.closest?.('a[data-profile-review-link="related"]');
    if (!link || !section.contains(link) || (link.target && link.target !== '_self')) return;
    const { top, bottom } = link.getBoundingClientRect();
    const fragment = window.location.hash.slice(1);
    const visible = top < window.innerHeight && bottom > 0 && (!fragment || fragment === 'reviews');
    window.history.replaceState({
      ...window.history.state,
      aisProfileReviewReturn: {
        owner,
        index: window.navigation.currentEntry.index,
        entryKey: window.navigation.currentEntry.key,
        href: link.href,
        position: 'related',
        ...(visible && { viewport: { fragment, top } }),
      },
    }, '');
  }

  // Hydration can stop a native activation before the review section receives it.
  document.addEventListener('click', remember, true);
  section.addEventListener('ais-profile-review-ready', event => {
    if (readerMoved) event.preventDefault();
    pendingInput.abort();
    document.removeEventListener('click', remember, true);
  }, { once: true });
})();
