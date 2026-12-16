import { mentions } from './history-crew'
export type HistoryRow = {
  html: string
  people: string[]
  videos: string[]
  date: string
}
const films = new Set(
  'odlH97QpxRQ TAVYXXB6_TU eTLAjE9yMdw GSPs0_nNrus bTA-8EgoPiA 3q-s5AvluUY LCMEB9DmaC8 03XvopRIHCc rMmc6GhfNfE oCuCHHE1wf8 6qTAqXaM9l8 eggz_aqDGmU U1YbIpRy9Xk Fy27JdYPero V_EH0cc5wvM HFN7eY1vd1s S0mcxOZsTsg jQzpb3h4dMA jW3rnFezgX4 v39e-uacOOU 9ni2F4Wlhx4 vNqeb3PJyAQ a4vgJnywy6o AyDoNaEpXKA NnNBoKdGoOQ JQMP62SQrA0 u0HOfz3xaUw YzC75SLrPwM NqAzJ4gpALI wBTnGGmUQG4 nylh_mzyxsw PaSuid2P5oY yxiBkBJzX50 QMjySvHdpWw VVY_CEImZRU YCqrWXvfca8'.split(
    ' ',
  ),
)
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
const undated = new Set([0, 1, 811])
// Place joint accounts at the first dated public report in the paragraph.
const datedReports: Record<number, string> = {
  36: '2022-02', // 938438678164934656
  37: '2022-09', // 1015876977795809351
  38: '2022-10', // A悠
  246: '2023-05',
}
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
  const dates: string[] = []
  let month = ''
  let year = ''
  let topic = 2
  for (const [i, row] of original.entries()) {
    if (topics.includes(i)) {
      topic = i
      month = ''
      year = ''
      continue
    }
    if (row.startsWith('<h3')) continue
    const previous = year
    year = yearOverrides[i] ?? row.match(/^<p[^>]*>(20\d\d)年/)?.[1] ?? year
    if (previous !== year) month = ''
    const m = row.match(/^<p[^>]*>(?:20\d\d年)?(1[0-2]|[1-9])月/)
    if (m) month = '-' + m[1].padStart(2, '0')
    dates[i] = datedReports[i] ?? year + (month || '-12')
    const key = undated.has(i) ? '' : dates[i].slice(0, 4)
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
  const shown = new Set<string>()
  const used = new Set<number>()
  const claim = (ids: number[]) =>
    ids
      .filter((i) => {
        if (used.has(i)) return false
        used.add(i)
        return true
      })
      .map((i): HistoryRow => {
        const videos: string[] = []
        for (const url of links(original[i])) {
          const id = url.match(
            /^https:\/\/www\.youtube\.com\/(?:watch\?v=|live\/|shorts\/)([\w-]{11})/,
          )?.[1]
          if (id && films.has(id) && !shown.has(id)) {
            videos.push(id)
            shown.add(id)
          }
        }
        return {
          html: blocks[i],
          people: mentions(original[i]),
          date: dates[i],
          videos,
        }
      })
  return {
    memory(block: number) {
      const [row] = claim([block])
      if (!row || !row.html.startsWith('<p'))
        throw new Error('Invalid memory block ' + block)
      return row.html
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
          title:
            heading === 2 ? '' : blocks[heading].replace(/<[^>]+>/g, '').trim(),
          rows: claim(ids),
        }))
        .filter((group) => group.rows.length)
    },
    slices(year: string) {
      return this.remaining(year).flatMap(({ title, rows }) => {
        const parts: { date: string; title: string; rows: HistoryRow[] }[] = []
        for (const row of rows) {
          const last = parts.at(-1)
          if (!last || last.date !== row.date || last.rows.length >= 5)
            parts.push({ date: row.date, title, rows: [row] })
          else last.rows.push(row)
        }
        return parts
      })
    },
    check() {
      if (shown.size !== films.size)
        throw new Error('Missing recording in history gallery')
      if (used.size !== 804)
        throw new Error(
          'Missing contributor history records: ' + (804 - used.size),
        )
    },
  }
}
