import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { parse } from 'parse5'

// Read only the published Japanese page. Private ledgers and account IDs
// are never inputs to this export.
const page = parse(await readFile('dist/contributors/index.html', 'utf8'))
const attr = (el, key) => el.attrs?.find((a) => a.name === key)?.value
const has = (el, key) => attr(el, key) !== undefined
const cls = (el, key) => attr(el, 'class')?.split(/\s+/).includes(key)
function* walk(root) {
  for (const el of root.childNodes ?? []) {
    if (!el.tagName) continue
    yield el
    yield* walk(el)
  }
}
function personLabel(node) {
  return node.tagName === 'button' && has(node, 'data-person')
    ? text(node.childNodes.find((child) => cls(child, 'history-person-label')))
    : undefined
}
function text(node) {
  if (!node || node.tagName === 'svg') return ''
  if (node.nodeName === '#text') return node.value
  const parts = []
  let inline = ''
  for (const child of node.childNodes ?? []) {
    const label = has(child, 'data-date-prefix')
      ? text(child)
      : personLabel(child)
    if (child.nodeName === '#text' || label !== undefined) {
      inline += label ?? child.value
    } else {
      if (inline) parts.push(inline)
      inline = ''
      parts.push(text(child))
    }
  }
  if (inline) parts.push(inline)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}
const unique = (list) => [...new Set(list.filter(Boolean))]
const events = []
const known = new Set()
function collect(node, kind, date, anchor, heading, skip = () => false) {
  const scope = [...walk(node)].filter((el) => !skip(el))
  const profiles = scope.filter((el) => has(el, 'data-profile-name'))
  // Credits are supplied by the activity and chapter data. Inline display
  // can show different spellings or repeated mentions of the same person.
  const people = has(node, 'data-record-people')
    ? JSON.parse(attr(node, 'data-record-people'))
    : scope
        .filter((el) => has(el, 'data-person'))
        .map((el) => attr(el, 'data-person'))
  const roles = profiles.map((el) => ({
    name: attr(el, 'data-profile-name'),
    player: attr(el, 'data-player'),
    role: text([...walk(el)].find((x) => x.tagName === 'p')),
    source: attr(
      [...walk(el)].find((x) => x.tagName === 'a'),
      'href',
    ),
  }))
  const recordings = new Set(
    JSON.parse(attr(node, 'data-record-videos') ?? '[]'),
  )
  // Preserve each full recording URL. Extra playback shortcuts point into
  // the same source and do not change its identity in the archive.
  const sources = unique(
    scope
      .filter((el) => el.tagName === 'a')
      .map((el) => {
        const url = attr(el, 'href')
        if (!has(el, 'data-start')) return url
        if (
          recordings.has(attr(el, 'data-film')) &&
          el.childNodes.some((child) => child.tagName === 'img')
        )
          return url?.replace(/&t=\d+s$/, '')
      })
      .filter((url) => url?.startsWith('https://')),
  )
  const summary =
    unique(
      scope.flatMap((el) => {
        if (cls(el, 'scores'))
          return el.childNodes
            .filter((x) => x.tagName === 'div')
            .map((x) => text(x).replace(/^(\d+) (.+)$/, '$2 $1点'))
        return ['p', 'li'].includes(el.tagName) ? [text(el)] : []
      }),
    ).join(' ') || heading
  const id = createHash('sha256')
    .update(
      JSON.stringify([
        kind,
        date,
        anchor,
        heading,
        summary,
        sources,
        roles,
        people,
      ]),
    )
    .digest('hex')
    .slice(0, 32)
  if (known.has(id)) throw new Error('Duplicate record ' + id)
  known.add(id)
  events.push({
    id,
    kind,
    date,
    anchor,
    heading,
    summary,
    sources,
    people: unique([...roles.map((r) => r.name), ...people]),
    roles,
  })
}
const root = [...walk(page)].find((el) => attr(el, 'id') === 'history')
for (const station of [...walk(root)].filter((el) => has(el, 'data-station'))) {
  const anchor = attr(station, 'id') || 'year-' + attr(station, 'data-era')
  for (const el of walk(station)) {
    if (cls(el, 'chapter') || cls(el, 'stop') || cls(el, 'roadmap-item')) {
      const chapter = cls(el, 'chapter')
      const future = cls(el, 'roadmap-item')
      const children = [...walk(el)]
      const title = text(
        children.find((x) => (chapter ? cls(x, 'kicker') : x.tagName === 'h4')),
      )
      const date = future
        ? null
        : attr(
            children.find((x) => x.tagName === 'time'),
            'datetime',
          )
      collect(
        el,
        attr(el, 'data-kind') ?? (future ? 'future' : 'event'),
        date,
        attr(el, 'id') ?? anchor,
        title,
        (x) => {
          for (let p = x; p && p !== el; p = p.parentNode)
            if (has(p, 'data-records')) return true
          return false
        },
      )
    }
    if (has(el, 'data-records')) {
      const containing = el.parentNode
      for (const row of el.childNodes.filter((x) => has(x, 'data-search'))) {
        collect(
          row,
          'activity',
          attr(row, 'data-period') || attr(station, 'data-era'),
          attr(containing, 'id') || anchor,
          '活動の記録',
        )
      }
    }
  }
}
if (
  !events.length ||
  !events.some((e) => e.roles.length) ||
  events.some((e) => !e.heading || !e.summary)
)
  throw new Error('Incomplete archive')
const groups = JSON.parse(attr(root, 'data-name-groups'))
if (process.argv.includes('--public')) {
  // Alpha matches Vectorize IDs only against the current public page.
  const entries = events.map(
    ({ id, kind, date, anchor, heading, summary, people }) => ({
      id,
      kind,
      date,
      anchor,
      heading,
      summary,
      people,
    }),
  )
  await writeFile(
    'dist/history-knowledge.json',
    JSON.stringify({ schema: 1, groups, events: entries }) + '\n',
  )
} else {
  process.stdout.write(JSON.stringify({ schema: 1, groups, events }) + '\n')
}
