import type { historySearchEntries } from './history-search.ts'

export function matchHistoryHeadlines(
  entries: ReturnType<typeof historySearchEntries>,
  query: string,
) {
  const term = query.normalize('NFKC').trim().toLowerCase()
  if ([...term].length < 2) return []
  return entries
    .filter(({ title }) => title.normalize('NFKC').toLowerCase().includes(term))
    .slice(0, 5)
    .map((entry, index) => ({
      ...entry,
      section: entry.title,
      contentType: 'page',
      rank: index + 1,
    }))
}
