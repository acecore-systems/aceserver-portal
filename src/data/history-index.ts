// Blocks correspond to top-level Markdown elements, including headings.
// Keep the original order for continuations and lists. A source shared by
// several profiles is published once, with the first matching event.
const context: Record<string, number[]> = {
  betweenTowerNoneViolet: [20],
  springFestivalPvpFinalist: [103, 104, 105],
  raceAnnounce: [114],
  filmingMap: [154, 155, 156],
  summerEventDecidingMatch: [193, 194],
  harubiePveMap: [240],
  summerFireworksPreparation: [259, 261],
  lobbyBuildAndPhotography: [276],
  winterSnowballYMDa3: [325, 327],
  technicalLecture: [800],
  endExpeditionHelpLua: [375],
  festival: [293, 294, 589, 590, 591, 592, 593],
}

const topics = [2, 30, 69, 380, 607]
const undated = new Set([0, 1, 36, 37, 38, 811])
const yearOverrides: Record<number, string> = {
  32: '2021',
  151: '2023',
  179: '2022',
  202: '2024',
  367: '2025',
}

export function historyIndex(japanese: string, translated: string) {
  const split = (html: string) =>
    html.trim().split(/(?=<(?:h[23]|p|ul)(?:\s|>))/u)
  const original = split(japanese)
  const blocks = split(translated)
  if (
    original.length !== 812 ||
    blocks.length !== original.length ||
    topics.some((i) => !blocks[i].startsWith('<h2'))
  )
    throw new Error('Review contributor history block mapping')
  const links = (row: string) =>
    Array.from(row.matchAll(/href="(https?:[^"]+)"/g), (m) =>
      m[1].replaceAll('&amp;', '&'),
    )
  const bySource = new Map<string, number>()
  const byYear = new Map<string, Map<number, number[]>>()
  let year = ''
  let topic = 2
  for (const [i, row] of original.entries()) {
    if (topics.includes(i)) {
      topic = i
      year = ''
      continue
    }
    if (row.startsWith('<h3')) continue
    year = yearOverrides[i] ?? row.match(/^<p[^>]*>(20\d\d)年/)?.[1] ?? year
    const key = undated.has(i) ? '' : year
    if (!key && !undated.has(i))
      throw new Error('Missing year for history block ' + i)
    if (!byYear.has(key)) byYear.set(key, new Map())
    const group = byYear.get(key)!
    if (!group.has(topic)) group.set(topic, [])
    group.get(topic)!.push(i)
    const sources = links(row)
    if (sources.join('\n') !== links(blocks[i]).join('\n'))
      throw new Error('History source mismatch in block ' + i)
    for (const url of sources) bySource.set(url, i)
  }
  const used = new Set<number>()
  const claim = (ids: number[]) =>
    ids
      .filter((i) => {
        if (used.has(i)) return false
        used.add(i)
        return true
      })
      .map((i) => blocks[i])
  return {
    memory(block: number) {
      const [html] = claim([block])
      if (!html || !html.startsWith('<p'))
        throw new Error('Invalid memory block ' + block)
      return html
    },
    event(id: string, sources: string[]) {
      const ids = [...(context[id] ?? [])]
      for (const source of sources) {
        const i = bySource.get(source)
        if (i !== undefined) ids.push(i)
      }
      return claim(ids.sort((a, b) => a - b))
    },
    remaining(year: string) {
      return [...(byYear.get(year) ?? [])]
        .map(([heading, ids]) => ({
          title: blocks[heading].replace(/<[^>]+>/g, '').trim(),
          rows: claim(ids),
        }))
        .filter((group) => group.rows.length)
    },
    check() {
      if (used.size !== 804)
        throw new Error(
          'Missing contributor history records: ' + (804 - used.size),
        )
    },
  }
}
