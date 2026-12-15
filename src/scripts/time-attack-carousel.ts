// スクリーンショットのカルーセル。JS なしでも先頭の画像は静的 HTML で見える。
// 画像が 2 枚以上のときだけ操作部を表示する。
export function initTimeAttackCarousel(root: HTMLElement) {
  const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-slide]'))
  const dots = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-dot]'),
  )
  const controls = root.querySelector<HTMLElement>('[data-controls]')
  const previous = root.querySelector<HTMLButtonElement>('[data-prev]')
  const next = root.querySelector<HTMLButtonElement>('[data-next]')
  const status = root.querySelector<HTMLElement>('[data-status]')
  const viewport = root.querySelector<HTMLElement>('[data-slides]')
  if (
    slides.length < 2 ||
    !controls ||
    !previous ||
    !next ||
    !status ||
    !viewport
  )
    return

  const total = slides.length
  let current = 0

  const show = (index: number) => {
    current = (index + total) % total
    slides.forEach((slide, position) => {
      slide.hidden = position !== current
    })
    dots.forEach((dot, position) => {
      if (position === current) dot.setAttribute('aria-current', 'true')
      else dot.removeAttribute('aria-current')
    })
    status.textContent = `${current + 1} / ${total}`
  }

  controls.hidden = false
  previous.addEventListener('click', () => show(current - 1))
  next.addEventListener('click', () => show(current + 1))
  dots.forEach((dot, position) => {
    dot.addEventListener('click', () => show(position))
  })
  root.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      show(current - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      show(current + 1)
    }
  })
}
