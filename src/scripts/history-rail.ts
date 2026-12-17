type Point = { x: number; y: number }
type Segment = { a: Point; b: Point; c: Point; d: Point }

// Each point is a turn with a vertical tangent. Cross between cards and
// take shorter bends next to long records, including after a search.
function route(cards: HTMLElement[], bounds: DOMRect, clearance: number) {
  const points: Point[] = []
  const { width, height } = bounds
  const edges = new Map<Element, number>()
  for (const [index, card] of cards.entries()) {
    const rect = card.getBoundingClientRect()
    if (!rect.height) continue
    const right = !!card.closest('[data-right]')
    const edge = (right ? rect.right : rect.left) - bounds.left
    edges.set(card, edge)
    const room = right ? width - edge : edge
    const inset = Math.min(clearance, room / 2)
    const top = Math.max(0, rect.top - bounds.top - clearance * 0.75)
    const bottom = Math.min(height, rect.bottom - bounds.top + clearance * 0.75)
    const bends = Math.max(
      1,
      Math.round((bottom - top) / (200 + (index % 4) * 45)),
    )
    for (let n = 0; n <= bends; n++) {
      const reach = ((index * 7 + n * 3) % 11) / 55
      const fraction = (n + index) % 2 ? 1 - reach : reach
      const offset = inset + (room - 2 * inset) * fraction
      points.push({
        x: right ? width - offset : offset,
        y: top + ((bottom - top) * n) / bends,
      })
    }
  }
  if (points.length) {
    points[0].y = 0
    points[points.length - 1].y = height
  }
  const segments: Segment[] = []
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      d = points[i]
    const dx = d.x - a.x,
      dy = d.y - a.y
    if (Math.abs(dx) < 1.35 * dy) {
      segments.push({
        a,
        b: { x: a.x, y: a.y + dy * 0.43 },
        c: { x: d.x, y: d.y - dy * 0.43 },
        d,
      })
      continue
    }
    // Round both ends of a long crossing independently. A single cubic
    // would have to turn through nearly 90 degrees in just a few pixels.
    const r = dy * 0.38
    const run = Math.sign(dx) * r
    const rise = ((dy - 2 * r) * run) / dx
    const start = { x: a.x + run, y: a.y + r + rise }
    const end = { x: d.x - run, y: d.y - r - rise }
    const handle = 0.55
    segments.push(
      {
        a,
        b: { x: a.x, y: a.y + handle * r },
        c: { x: start.x - handle * run, y: start.y - handle * rise },
        d: start,
      },
      { a: start, b: start, c: end, d: end },
      {
        a: end,
        b: { x: end.x + handle * run, y: end.y + handle * rise },
        c: { x: d.x, y: d.y - handle * r },
        d,
      },
    )
  }
  return { segments, edges }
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
  const days = terrain.querySelectorAll<HTMLElement>('.rail-day')
  const cards = [
    ...terrain.querySelectorAll<HTMLElement>(
      '.origin,.prologue,.atlas,[data-station] > article,.context',
    ),
  ]
  const stations = [...terrain.querySelectorAll<HTMLElement>('[data-station]')]
  terrain.setAttribute('data-routed', '')
  let segments: Segment[] = []
  let end: HTMLElement | undefined
  let frame = 0
  let layout = true
  function draw() {
    frame = 0
    const bounds = rail.getBoundingClientRect()
    const positions: [HTMLElement, number, number?][] = []
    function locate(node: HTMLElement, edge?: number) {
      const rect = node.getBoundingClientRect()
      if (!rect.height || !segments.length) return
      const x = xAt(segments, rect.top + rect.height / 2 - bounds.top)
      positions.push([
        node,
        x,
        edge === undefined ? undefined : Math.abs(x - edge),
      ])
    }
    if (layout) {
      layout = false
      const clearance = parseFloat(getComputedStyle(signs[0]).width) / 2 + 6
      const curve = route(cards, bounds, clearance)
      segments = curve.segments
      days.forEach((day) =>
        locate(day, curve.edges.get(day.closest('article')!)),
      )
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
        positions.push([buffer, segments[segments.length - 1].d.x])
      }
      paint(rail, segments)
    }
    signs.forEach((sign) => locate(sign))
    for (const [node, x, link] of positions) {
      node.style.setProperty('--x', x + 'px')
      if (link !== undefined) node.style.setProperty('--link', link + 'px')
    }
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
