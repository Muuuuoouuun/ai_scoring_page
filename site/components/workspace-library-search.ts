import type {PrivateRecord} from './RecordForm';

function normalized(value: unknown): string {
  return typeof value === 'string' ? value.normalize('NFKC').trim().toLowerCase() : '';
}

export function matchingTextRanges(text: string, terms: readonly string[]) {
  const compatible = text.normalize('NFKC');
  const folded = compatible.toLowerCase();
  const hits: {start: number; end: number}[] = [];
  for (const term of terms) {
    if (!term) continue;
    let start = folded.indexOf(term);
    while (start !== -1) {
      hits.push({start, end: start + term.length});
      start = folded.indexOf(term, start + 1);
    }
  }
  if (!hits.length) return hits;
  // Case folding and compatibility characters can change the length of the saved text.
  if (text !== compatible || text.length !== folded.length) {
    if (typeof Intl.Segmenter !== 'function') return [];
    const offsets: {start: number; end: number}[] = [];
    for (const {index, segment} of new Intl.Segmenter('ko').segment(text)) {
      const original = {start: index, end: index + segment.length};
      for (let i = 0; i < segment.normalize('NFKC').toLowerCase().length; i++) offsets.push(original);
    }
    for (const hit of hits) {
      hit.start = offsets[hit.start].start;
      hit.end = offsets[hit.end - 1].end;
    }
  }
  const ranges: typeof hits = [];
  for (const hit of hits.sort((a, b) => a.start - b.start)) {
    const previous = ranges[ranges.length - 1];
    if (previous && hit.start <= previous.end) previous.end = Math.max(previous.end, hit.end);
    else ranges.push(hit);
  }
  return ranges;
}

export function filterWorkspaceLibrary(
  tools: PrivateRecord[], collections: PrivateRecord[], query: string, status: string, collectionId: string,
) {
  const terms = Array.from(new Set(normalized(query).split(/\s+/).filter(Boolean)));
  const matches = (fields: unknown[]) => {
    const values = fields.map(normalized);
    return terms.every(term => values.some(value => value.includes(term)));
  };
  const byId = new Map(collections.map(collection => [collection.id, collection.payload]));
  const visibleTools = tools.filter(({payload}) => {
    if (status !== 'all' && payload.status !== status) return false;
    if (collectionId && payload.collection !== collectionId) return false;
    const group = byId.get(payload.collection);
    return matches([payload.name, payload.purpose, payload.note, payload.plan, group?.name, group?.description]);
  });
  const visibleCollections = terms.length
    ? collections.filter(({id, payload}) => (!collectionId || id === collectionId) && matches([payload.name, payload.description]))
    : collections;
  return {visibleTools, visibleCollections, hasQuery: terms.length > 0, terms};
}
