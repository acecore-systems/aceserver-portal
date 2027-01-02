// Viewport coordinates, as returned by getBoundingClientRect().
type Box = { top: number; bottom: number }

// Judged from the actual layout so the breakpoint lives only in CSS.
export const isStacked = (first: Box, second: Box) =>
  second.top >= first.bottom - 1

export const isMostlyVisible = (box: Box, view: Box) =>
  Math.min(box.bottom, view.bottom) - Math.max(box.top, view.top) >=
  Math.min(box.bottom - box.top, view.bottom - view.top) * 0.75

export const isNear = (top: number, expected: number, height: number) =>
  Math.abs(top - expected) <= height * 0.25

// Smallest scroll that brings the box into the view; its top wins if too tall.
export const revealDelta = (box: Box, view: Box) =>
  box.top < view.top
    ? box.top - view.top
    : Math.max(0, Math.min(box.bottom - view.bottom, box.top - view.top))
