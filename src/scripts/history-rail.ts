// Generate a seamless tile instead of an SVG as tall as the complete archive.
// Cubic control points at 1/3 and 2/3 make y linear in t, so badges can
// share the exact curve without measuring thousands of pixels of path.
function shape(width: number, inset: number) {
  const run = width - inset * 2
  const step = Math.round(Math.max(150, Math.min(345, width * 1.25)))
  const stops = [0, 1, 0.14, 0.86, 0, 0.73, 0].map((x) => inset + x * run)
  const height = step * (stops.length - 1)
  let path = 'M ' + inset + ' 0'
  for (let i = 1; i < stops.length; i++) {
    const y = i * step
    path += ` C ${stops[i - 1]} ${y - (step * 2) / 3} ${stops[i]} ${y - step / 3} ${stops[i]} ${y}`
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" fill="none">
    <path d="${path}" stroke="#fff4d7" stroke-opacity=".65" stroke-width="20"/>
    <path d="${path}" stroke="#223d36" stroke-width="16"/>
    <path d="${path}" stroke="#ffdb88" stroke-width="8" stroke-dasharray="9 5"/>
  </svg>`
  return {
    height,
    image: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    at(y: number) {
      const position = (Math.max(0, y) % height) / step
      const i = Math.floor(position)
      const t = position - i
      return stops[i] + (stops[i + 1] - stops[i]) * t * t * (3 - 2 * t)
    },
  }
}

export function connectRails(map: HTMLElement) {
  const terrain = map.querySelector<HTMLElement>('.terrain')!
  const rail = terrain.querySelector<HTMLElement>('.rail-route')!
  const buffer = rail.querySelector<HTMLElement>('.rail-buffer')!
  const signs = terrain.querySelectorAll<HTMLElement>('.rail-period > time')
  const days = terrain.querySelectorAll<HTMLElement>('.rail-day')
  const stations = [...terrain.querySelectorAll<HTMLElement>('[data-station]')]
  let curve: ReturnType<typeof shape>
  let size = ''
  let end: HTMLElement | undefined
  let frame = 0
  let layout = true
  function draw() {
    frame = 0
    const bounds = rail.getBoundingClientRect()
    const positions: [HTMLElement, number][] = []
    function locate(node: HTMLElement) {
      const rect = node.getBoundingClientRect()
      if (rect.height)
        positions.push([
          node,
          curve.at(rect.top + rect.height / 2 - bounds.top),
        ])
    }
    if (layout) {
      layout = false
      const inset = parseFloat(getComputedStyle(rail).paddingLeft)
      const key = bounds.width + ':' + inset
      if (size !== key) {
        size = key
        curve = shape(bounds.width, inset)
        terrain.style.setProperty('--rail-origin', 'var(--inset)')
        rail.style.backgroundImage = curve.image
        rail.style.backgroundSize = '100% ' + curve.height + 'px'
      }
      days.forEach(locate)
      positions.push([buffer, curve.at(bounds.height)])
      // Continue the last visible landscape behind the closing note.
      const last = stations.findLast((node) => !node.hidden)
      if (last) {
        const tail =
          terrain.getBoundingClientRect().bottom -
          last.getBoundingClientRect().bottom
        last.style.setProperty('--tail', Math.ceil(tail) + 'px')
      }
      if (end !== last) end?.style.removeProperty('--tail')
      end = last
    }
    // Sticky month signs slide along the railway as the reader scrolls.
    signs.forEach(locate)
    for (const [node, x] of positions) node.style.setProperty('--x', x + 'px')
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
  for (const node of stations) observer.observe(node)
  window.addEventListener('scroll', queue, { passive: true })
  refresh()
  return refresh
}
