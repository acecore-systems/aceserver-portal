type Point = { x: number; y: number }
type Segment = { a: Point; b: Point; c: Point; d: Point }

// The rail visits dates, not the corners of every card. In particular, a
// photograph growing taller must not introduce new turns into the journey.
function route(cards: HTMLElement[], bounds: DOMRect, clearance: number) {
  let lastX: number | undefined
  const labels: [HTMLElement, number, number?][] = []
  const points: Point[] = []
  const { width, height } = bounds
  for (const card of cards) {
    const rect = card.getBoundingClientRect()
    if (!rect.height) continue
    const right = !!card.closest('[data-right]')
    const edge = (right ? rect.right : rect.left) - bounds.left
    const room = right ? width - edge : edge
    const offset = Math.max(Math.min(clearance, room / 2), room * 0.42)
    const x = right ? width - offset : offset
    if (!points.length) points.push({ x, y: 0 })
    lastX = x
    const station = card.closest('[data-station]')
    if (!station) continue
    const period = station.parentElement!
    const sign = period.querySelector('time')
    if (
      sign?.parentElement === period &&
      station === period.querySelector('[data-station]:not([hidden])')
    ) {
      const y =
        period.getBoundingClientRect().top - bounds.top + sign.offsetHeight / 2
      labels.push([sign, x])
      if (y > 0) points.push({ x, y })
    }
    for (const day of card.querySelectorAll<HTMLElement>(
      '.rail-day:not([hidden])',
    )) {
      const box = day.getBoundingClientRect()
      if (!box.height) continue
      points.push({ x, y: box.top + box.height / 2 - bounds.top })
      labels.push([day, x, Math.abs(edge - x)])
    }
  }
  if (lastX !== undefined) points.push({ x: lastX, y: height })
  const segments: Segment[] = []
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      d = points[i]
    const rise = (d.y - a.y) * 0.38
    segments.push({
      a,
      b: { x: a.x, y: a.y + rise },
      c: { x: d.x, y: d.y - rise },
      d,
    })
  }
  for (const [node, x, link] of labels) {
    node.style.setProperty('--x', x + 'px')
    if (link !== undefined) node.style.setProperty('--link', link + 'px')
  }
  return segments
}

const ns = 'http://www.w3.org/2000/svg'
// Chunk the line to avoid a single SVG hundreds of thousands of pixels tall.
function paint(rail: HTMLElement, segments: Segment[]) {
  const paths = [...rail.querySelectorAll('svg')]
  let used = 0
  for (let i = 0; i < segments.length;) {
    const first = segments[i].a
    let d = `M ${first.x} 0`
    while (i < segments.length && segments[i].a.y - first.y < 1600) {
      const { b, c, d: end } = segments[i++]
      d += ` C ${b.x} ${b.y - first.y} ${c.x} ${c.y - first.y} ${end.x} ${end.y - first.y}`
    }
    let svg = paths[used++]
    if (!svg) {
      svg = document.createElementNS(ns, 'svg')
      svg.append(
        document.createElementNS(ns, 'path'),
        document.createElementNS(ns, 'path'),
      )
      rail.append(svg)
    }
    svg.style.top = first.y + 'px'
    for (const path of svg.querySelectorAll('path')) path.setAttribute('d', d)
  }
  for (const svg of paths.slice(used)) svg.remove()
}

export function connectRails(map: HTMLElement) {
  const terrain = map.querySelector<HTMLElement>('.terrain')!
  const rail = terrain.querySelector<HTMLElement>('.rail-route')!
  const sign = terrain.querySelector<HTMLElement>('.rail-period > time')!
  const cards = [
    ...terrain.querySelectorAll<HTMLElement>(
      '.origin,.prologue,.atlas,[data-station] > article,.context',
    ),
  ]
  const stations = [...terrain.querySelectorAll<HTMLElement>('[data-station]')]
  terrain.setAttribute('data-routed', '')
  let end: HTMLElement | undefined
  let frame = 0
  function draw() {
    frame = 0
    const bounds = rail.getBoundingClientRect()
    const clearance = parseFloat(getComputedStyle(sign).width) / 2 + 6
    const segments = route(cards, bounds, clearance)
    const last = stations.findLast((node) => !node.hidden)
    if (last) {
      const tail =
        terrain.getBoundingClientRect().bottom -
        last.getBoundingClientRect().bottom
      last.style.setProperty('--tail', Math.ceil(tail) + 'px')
    }
    if (end !== last) end?.style.removeProperty('--tail')
    end = last
    if (segments.length)
      terrain.style.setProperty('--rail-origin', segments[0].a.x + 'px')
    paint(rail, segments)
  }
  function refresh() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  const observer = new ResizeObserver(refresh)
  observer.observe(terrain)
  observer.observe(rail)
  for (const node of cards) observer.observe(node)
  refresh()
  return refresh
}
