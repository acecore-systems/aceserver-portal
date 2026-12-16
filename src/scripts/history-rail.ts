// All coordinates are local CSS pixels. Neighbours share the same
// boundary point and tangent, including when filters hide intervening stops.
export function connectRails(map: HTMLElement) {
  const list = map.querySelector<HTMLElement>('.terrain > [role=list]')!
  const nodes = Array.from(
    list.querySelectorAll<HTMLElement>('[data-station]'),
    (el) => ({
      el,
      pin: el.querySelector<HTMLElement>('.pin')!,
      card: el.querySelector('article')!,
      svg: el.querySelector<SVGSVGElement>('.wide-track')!,
    }),
  )
  function draw() {
    const stops = nodes
      .filter(({ el }) => !el.hidden)
      .map(({ el, pin, svg, card }) => {
        const r = el.getBoundingClientRect(),
          p = pin.getBoundingClientRect(),
          c = card.getBoundingClientRect()
        const x = p.left + p.width / 2 - r.left
        return {
          svg,
          x,
          y: p.top + p.height / 2 - r.top,
          height: r.height,
          width: r.width,
          top: c.top - r.top,
          bottom: c.bottom - r.top,
        }
      })
    const joint = (a: number, b: number) => ({
      x: (a + b) / 2,
      dx: (b - a) * 0.24,
    })
    const segments = stops.map(
      ({ svg, x, y, height: h, width: w, top, bottom }, i) => {
        const start = joint(stops[i - 1]?.x ?? x, x)
        const end = joint(x, stops[i + 1]?.x ?? x)
        const side = x > w / 2 ? 1 : -1
        const space = Math.min(x, w - x)
        const bend = Math.max(
          0,
          Math.min(space - 6, w * (0.038 + 0.016 * (i % 4))),
        )
        const a = Math.min(top + 12, y * 0.7)
        const b = Math.max(bottom - 12, y + (h - y) * 0.4)
        // Ease out from the card and back to its pin with vertical tangents.
        const bow = (from: number, to: number, reach: number) => {
          const step = (to - from) / 4
          const edge = x + Math.min(reach, step * 1.2) * side
          return [
            'C',
            x,
            from + step,
            edge,
            from + step,
            edge,
            from + 2 * step,
            'C',
            edge,
            to - step,
            x,
            to - step,
            x,
            to,
          ]
        }
        const d = [
          'M',
          start.x,
          0,
          'C',
          start.x + start.dx,
          9,
          x,
          top * 0.28,
          x,
          a,
          ...bow(a, y, bend * 0.65),
          ...bow(y, b, bend),
          'C',
          x,
          b + (h - b) * 0.46,
          end.x - end.dx,
          h - 9,
          end.x,
          h,
        ].join(' ')
        svg.removeAttribute('viewBox')
        const [rail, ties] = svg.querySelectorAll('path')
        rail.setAttribute('d', d)
        ties.setAttribute('d', d)
        return ties
      },
    )
    list.setAttribute('data-connected', '')
    // Continue the sleeper spacing across SVG edges.
    let offset = 0
    const lengths = segments.map((line) => line.getTotalLength())
    segments.forEach((line, i) => {
      line.style.strokeDashoffset = String(-offset)
      offset = (offset + lengths[i]) % 14
    })
  }
  let frame = 0
  function queue() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  const observer = new ResizeObserver(queue)
  observer.observe(list)
  nodes.forEach(({ el }) => observer.observe(el))
  queue()
  return queue
}
