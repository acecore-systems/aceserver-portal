// 総合 WR の推移。詳細ページだけでなく将来のトップページにも置けるよう、
// data-course-id を持つ要素ごとに読み取り API を取得して描画する。
// 通信・検証・頭部アイコンは time-attack.ts の関数を共有する。
import { isTimeAttackCourseId } from '../data/time-attack-id'
import {
  courseDetailUrl,
  createElement,
  createHeadIcon,
  MESSAGE_UNAVAILABLE,
  parseWrHistory,
  requestJson,
  type WrHistoryRow,
} from './time-attack'
import {
  formatRecordDate,
  formatTime,
  formatWrDiff,
} from './time-attack-format'

const PREVIEW_COUNT = 10
const MESSAGE_EMPTY = 'WR の推移はまだありません'

// 見出し・状態表示・表・すべて表示ボタンを data 属性で探して描画する。
export function renderWrHistory(container: HTMLElement, rows: WrHistoryRow[]) {
  const status = container.querySelector<HTMLElement>('[data-wr-status]')
  const wrap = container.querySelector<HTMLElement>('[data-wr-wrap]')
  const body = container.querySelector<HTMLElement>('[data-wr-body]')
  const toggle = container.querySelector<HTMLButtonElement>('[data-wr-toggle]')
  if (!status || !wrap || !body || !toggle) return

  if (rows.length === 0) {
    showMessage(container, MESSAGE_EMPTY)
    return
  }

  // API は achievedAt の昇順。表示は新しい順にする。
  const newestFirst = [...rows].reverse()
  let expanded = false
  const draw = () => {
    const visible = expanded ? newestFirst : newestFirst.slice(0, PREVIEW_COUNT)
    body.replaceChildren(...visible.map(wrRow))
    toggle.setAttribute('aria-expanded', String(expanded))
    toggle.textContent = expanded
      ? '折りたたむ'
      : `すべて表示（全 ${newestFirst.length} 件）`
  }
  toggle.hidden = newestFirst.length <= PREVIEW_COUNT
  toggle.onclick = () => {
    expanded = !expanded
    draw()
  }
  draw()
  status.textContent = ''
  status.hidden = true
  wrap.hidden = false
}

export function showMessage(container: HTMLElement, message: string) {
  const status = container.querySelector<HTMLElement>('[data-wr-status]')
  const wrap = container.querySelector<HTMLElement>('[data-wr-wrap]')
  const toggle = container.querySelector<HTMLElement>('[data-wr-toggle]')
  if (status) {
    status.textContent = message
    status.hidden = false
  }
  if (wrap) wrap.hidden = true
  if (toggle) toggle.hidden = true
}

function wrRow(row: WrHistoryRow): HTMLTableRowElement {
  const player = createElement('td', 'ta-wr-player')
  player.append(
    createHeadIcon(row.skin),
    createElement('span', 'ta-wr-name', row.name),
  )
  const tr = createElement('tr')
  tr.append(
    createElement('td', 'ta-wr-date', formatRecordDate(row.achievedAt)),
    createElement('td', 'ta-wr-time', formatTime(row.totalMs)),
    player,
    createElement('td', 'ta-wr-diff', formatWrDiff(row.diffMs)),
  )
  return tr
}

export function initTimeAttackWrHistory(root: HTMLElement) {
  const courseId = root.dataset.courseId ?? ''
  if (!isTimeAttackCourseId(courseId)) {
    showMessage(root, MESSAGE_UNAVAILABLE)
    return
  }
  void loadWrHistory(root, courseId)
}

async function loadWrHistory(container: HTMLElement, courseId: string) {
  try {
    const { status, body } = await requestJson(courseDetailUrl(courseId))
    // 未知の ID は、記録がまだ送られていない公開コースとして扱う。
    if (status === 404) {
      renderWrHistory(container, [])
      return
    }
    if (status !== 200) throw new Error('unexpected status')
    renderWrHistory(container, parseWrHistory(body))
  } catch {
    showMessage(container, MESSAGE_UNAVAILABLE)
  }
}
