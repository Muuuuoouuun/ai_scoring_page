/** Competition ranking: 10, 10, 8 participants receive ranks 1, 1, 3. */
export function rankByCount<T>(items: readonly T[], count: (item: T) => number) {
  const sorted = [...items].sort((a, b) => count(b) - count(a));
  let rank = 0;
  return sorted.map((item, index) => {
    const value = count(item);
    if (index === 0 || count(sorted[index - 1]) !== value) rank = index + 1;
    const tied = rank < index + 1 || (index + 1 < sorted.length && count(sorted[index + 1]) === value);
    return { item, rank, tied };
  });
}
