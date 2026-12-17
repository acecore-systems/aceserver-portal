type Point = { x: number; y: number }
type Segment = { a: Point; b: Point; c: Point; d: Point }

type Stop = {
  top: number
  bottom: number
  x: number
  edge: number
  right: boolean
}

// The rail visits dates, not the corners of every card. In particular, a
// photograph growing taller must not introduce new turns into the journey.
function route(cards: HTMLElement[], bounds: DOMRect, clearance: number) {
  const stops: Stop[] = []
  const labels: [HTMLElement, number, number][] = []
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
    const top = rect.top - bounds.top
    const bottom = rect.bottom - bounds.top
    if (!stops.length) points.push({ x, y: 0 })
    stops.push({ top, bottom, x, edge, right })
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
  if (stops.length) points.push({ x: stops.at(-1)!.x, y: height })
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
  for (const [day, x, link] of labels) {
    day.style.setProperty('--x', x + 'px')
    day.style.setProperty('--link', link + 'px')
  }
  return { segments, stops }
}

function cubic(a: number, b: number, c: number, d: number, t: number) {
  const u = 1 - t
  return a * u * u * u + 3 * b * u * u * t + 3 * c * u * t * t + d * t * t * t
}

// Heights increase monotonically. Find the segment and the exact point
// on its cubic at the centre height of the moving month sign or day.
function xAt(segments: Segment[], y: number) {
  let lo = 0,
    hi = segments.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (segments[mid].d.y < y) lo = mid + 1
    else hi = mid
  }
  const { a, b, c, d } = segments[lo]
  let low = 0,
    high = 1
  for (let i = 0; i < 16; i++) {
    const t = (low + high) / 2
    if (cubic(a.y, b.y, c.y, d.y, t) < y) low = t
    else high = t
  }
  return cubic(a.x, b.x, c.x, d.x, (low + high) / 2)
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
      rail.insertBefore(svg, rail.lastElementChild)
    }
    svg.style.top = first.y + 'px'
    for (const path of svg.querySelectorAll('path')) path.setAttribute('d', d)
  }
  for (const svg of paths.slice(used)) svg.remove()
}

export function connectRails(map: HTMLElement) {
  const terrain = map.querySelector<HTMLElement>('.terrain')!
  const rail = terrain.querySelector<HTMLElement>('.rail-route')!
  const buffer = rail.querySelector<HTMLElement>('.rail-buffer')!
  const signs = terrain.querySelectorAll<HTMLElement>('.rail-period > time')
  const cards = [
    ...terrain.querySelectorAll<HTMLElement>(
      '.origin,.prologue,.atlas,[data-station] > article,.context',
    ),
  ]
  const stations = [...terrain.querySelectorAll<HTMLElement>('[data-station]')]
  terrain.setAttribute('data-routed', '')
  let segments: Segment[] = []
  let stops: Stop[] = []
  let end: HTMLElement | undefined
  let frame = 0
  let layout = true
  function draw() {
    frame = 0
    const bounds = rail.getBoundingClientRect()
    const clearance = parseFloat(getComputedStyle(signs[0]).width) / 2 + 6
    if (layout) {
      layout = false
      const curve = route(cards, bounds, clearance)
      segments = curve.segments
      stops = curve.stops
      const last = stations.findLast((node) => !node.hidden)
      if (last) {
        const tail =
          terrain.getBoundingClientRect().bottom -
          last.getBoundingClientRect().bottom
        last.style.setProperty('--tail', Math.ceil(tail) + 'px')
      }
      if (end !== last) end?.style.removeProperty('--tail')
      end = last
      buffer.hidden = !segments.length
      if (segments.length) {
        terrain.style.setProperty('--rail-origin', segments[0].a.x + 'px')
        buffer.style.setProperty('--x', segments.at(-1)!.d.x + 'px')
      }
      paint(rail, segments)
    }
    // At rest each month sign is on its own station. While it is pinned,
    // leave it in the margin if the rail passes underneath the text.
    if (!segments.length) return
    const positions: [HTMLElement, number][] = []
    for (const sign of signs) {
      const rect = sign.getBoundingClientRect()
      if (!rect.height) continue
      const y = rect.top + rect.height / 2 - bounds.top
      let x = xAt(segments, y)
      const nearby = stops.find(
        (stop) =>
          stop.top < y + rect.height / 2 + 3 &&
          stop.bottom > y - rect.height / 2 - 3,
      )
      if (nearby)
        x = nearby.right
          ? Math.max(x, nearby.edge + clearance)
          : Math.min(x, nearby.edge - clearance)
      positions.push([sign, x])
    }
    for (const [sign, x] of positions) sign.style.setProperty('--x', x + 'px')
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function refresh() {
    layout = true
    queue()
  }
  const observer = new ResizeObserver(refresh)
  observer.observe(terrain)
  observer.observe(rail)
  for (const node of cards) observer.observe(node)
  window.addEventListener('scroll', queue, { passive: true })
  refresh()
  return refresh
}
