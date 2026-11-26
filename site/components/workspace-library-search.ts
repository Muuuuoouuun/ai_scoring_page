import type {PrivateRecord} from './RecordForm';

function normalized(value: unknown): string {
  return typeof value === 'string' ? value.normalize('NFKC').trim().toLowerCase() : '';
}

export function filterWorkspaceLibrary(
  tools: PrivateRecord[], collections: PrivateRecord[], query: string, status: string, collectionId: string,
) {
  const terms = normalized(query).split(/\s+/).filter(Boolean);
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
  return {visibleTools, visibleCollections, hasQuery: terms.length > 0};
}
