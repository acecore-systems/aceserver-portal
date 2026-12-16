// タイムアタックの一覧・詳細。記録は閲覧時に読み取り API から取得する。
// API 値は textContent と検証済みの src だけで扱い、HTML として解釈しない。
import { isTimeAttackCourseId } from '../data/time-attack-id'
import {
  RACE_RECORD_ROWS,
  parseRaceRecordCatalog,
  pickRandomCourse,
  selectRaceRecordCourses,
  type RaceRecordCourse,
} from './home-race-records'
import {
  DEFAULT_HEAD_SRC,
  formatDiff,
  formatRecordDate,
  formatTime,
  headIconSrc,
  isNonNegativeInteger,
  segmentLabel,
} from './time-attack-format'

const REQUEST_TIMEOUT_MS = 10_000
export const MESSAGE_UNAVAILABLE = '記録を取得できませんでした'
const MESSAGE_EMPTY = 'まだ記録がありません'
const EMPTY_VALUE = '—'

export interface TopRecord {
  uuid: string
  name: string
  totalMs: number
  recordedAt: number
  skin: string | null
}

export interface CourseSummary {
  id: string
  laps: number
  segments: number
  entrants: number
  updatedAt: number
  top: TopRecord | null
}

export interface RankingRow {
  rank: number
  uuid: string
  name: string
  totalMs: number
  recordedAt: number
  skin: string | null
}

export interface SegmentRecord {
  segment: number
  ms: number
  uuid: string
  name: string | null
  skin: string | null
}

export interface CourseDetail {
  course: {
    id: string
    mode: string
    laps: number
    segments: number
    orderedCheckpoints: boolean
    updatedAt: number
  }
  ranking: RankingRow[]
  segmentRecords: SegmentRecord[]
  playerSegments: Record<string, (number | null)[]>
}

// 総合 WR の推移 1 行。diffMs は直前の WR との差（負数 = 短縮）で、最初の行は null。
export interface WrHistoryRow {
  achievedAt: number
  totalMs: number
  uuid: string
  name: string
  skin: string | null
  diffMs: number | null
}

type JsonObject = Record<string, unknown>

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'
const isNullableText = (value: unknown): value is string | null =>
  value === null || typeof value === 'string'
const hasOwn = (object: object, key: string) =>
  Object.prototype.hasOwnProperty.call(object, key)

function objectOf(value: unknown): JsonObject {
  if (!isObject(value)) throw new Error('invalid payload')
  return value
}

function arrayOf(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('invalid payload')
  return value
}

function parseTop(value: unknown): TopRecord | null {
  if (value === null) return null
  const item = objectOf(value)
  if (
    !isText(item.uuid) ||
    !isText(item.name) ||
    !isNonNegativeInteger(item.totalMs) ||
    !isNonNegativeInteger(item.recordedAt) ||
    !isNullableText(item.skin)
  )
    throw new Error('invalid payload')
  return {
    uuid: item.uuid,
    name: item.name,
    totalMs: item.totalMs,
    recordedAt: item.recordedAt,
    skin: item.skin,
  }
}

function parseCourseSummary(value: unknown): CourseSummary {
  const item = objectOf(value)
  if (
    !isText(item.id) ||
    !isNonNegativeInteger(item.laps) ||
    !isNonNegativeInteger(item.segments) ||
    !isNonNegativeInteger(item.entrants) ||
    !isNonNegativeInteger(item.updatedAt)
  )
    throw new Error('invalid payload')
  return {
    id: item.id,
    laps: item.laps,
    segments: item.segments,
    entrants: item.entrants,
    updatedAt: item.updatedAt,
    top: parseTop(item.top),
  }
}

function parseRankingRow(value: unknown): RankingRow {
  const item = objectOf(value)
  if (
    !isNonNegativeInteger(item.rank) ||
    !isText(item.uuid) ||
    !isText(item.name) ||
    !isNonNegativeInteger(item.totalMs) ||
    !isNonNegativeInteger(item.recordedAt) ||
    !isNullableText(item.skin)
  )
    throw new Error('invalid payload')
  return {
    rank: item.rank,
    uuid: item.uuid,
    name: item.name,
    totalMs: item.totalMs,
    recordedAt: item.recordedAt,
    skin: item.skin,
  }
}

function parseSegmentRecord(value: unknown): SegmentRecord {
  const item = objectOf(value)
  if (
    !isNonNegativeInteger(item.segment) ||
    !isNonNegativeInteger(item.ms) ||
    !isText(item.uuid) ||
    !isNullableText(item.name) ||
    !isNullableText(item.skin)
  )
    throw new Error('invalid payload')
  return {
    segment: item.segment,
    ms: item.ms,
    uuid: item.uuid,
    name: item.name,
    skin: item.skin,
  }
}

function parseCourseList(body: unknown): CourseSummary[] {
  return arrayOf(objectOf(body).courses).map(parseCourseSummary)
}

function parseCourseDetail(body: unknown): CourseDetail {
  const data = objectOf(body)
  const course = objectOf(data.course)
  if (
    !isText(course.id) ||
    !isText(course.mode) ||
    !isNonNegativeInteger(course.laps) ||
    !isNonNegativeInteger(course.segments) ||
    typeof course.orderedCheckpoints !== 'boolean' ||
    !isNonNegativeInteger(course.updatedAt)
  )
    throw new Error('invalid payload')
  const segmentCount = course.segments
  const playerSegments = objectOf(data.playerSegments)
  for (const segments of Object.values(playerSegments)) {
    const list = arrayOf(segments)
    if (
      list.length !== segmentCount ||
      !list.every((ms) => ms === null || isNonNegativeInteger(ms))
    )
      throw new Error('invalid payload')
  }
  return {
    course: {
      id: course.id,
      mode: course.mode,
      laps: course.laps,
      segments: course.segments,
      orderedCheckpoints: course.orderedCheckpoints,
      updatedAt: course.updatedAt,
    },
    ranking: arrayOf(data.ranking).map(parseRankingRow),
    segmentRecords: arrayOf(data.segmentRecords).map(parseSegmentRecord),
    playerSegments: playerSegments as Record<string, (number | null)[]>,
  }
}

function parseWrRow(value: unknown): WrHistoryRow {
  const item = objectOf(value)
  if (
    !isNonNegativeInteger(item.achievedAt) ||
    !isNonNegativeInteger(item.totalMs) ||
    !isText(item.uuid) ||
    !isText(item.name) ||
    !isNullableText(item.skin) ||
    !(
      item.diffMs === null ||
      (typeof item.diffMs === 'number' && Number.isSafeInteger(item.diffMs))
    )
  )
    throw new Error('invalid payload')
  return {
    achievedAt: item.achievedAt,
    totalMs: item.totalMs,
    uuid: item.uuid,
    name: item.name,
    skin: item.skin,
    diffMs: item.diffMs,
  }
}

// 詳細 API 応答の wrHistory（昇順）を検証して返す。省略時の扱いは呼び出し側で決める。
export function parseWrHistory(body: unknown): WrHistoryRow[] {
  return arrayOf(objectOf(body).wrHistory).map(parseWrRow)
}

export const courseDetailUrl = (id: string) =>
  `/api/time-attack/course?id=${encodeURIComponent(id)}`

// 通信失敗・タイムアウトは throw する。HTTP の状態は呼び出し側で判断する。
export async function requestJson(
  url: string,
): Promise<{ status: number; body?: unknown }> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!response.ok) return { status: response.status }
    return { status: response.status, body: await response.json() }
  } finally {
    window.clearTimeout(timer)
  }
}

export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

// 頭部アイコンは隣のプレイヤー名が伝えるため装飾扱いとし、alt は空にする。
// 読み込めないときは既定アイコンへ一度だけ差し替える。
export function createHeadIcon(skin: string | null): HTMLImageElement {
  const icon = createElement('img', 'ta-head')
  icon.width = 32
  icon.height = 32
  icon.alt = ''
  icon.loading = 'lazy'
  icon.decoding = 'async'
  icon.addEventListener('error', () => {
    if (icon.getAttribute('src') === DEFAULT_HEAD_SRC) return
    icon.src = DEFAULT_HEAD_SRC
  })
  icon.src = headIconSrc(skin)
  return icon
}

function setCardMessage(card: HTMLElement, message: string) {
  card
    .querySelector('[data-ta-record]')
    ?.replaceChildren(createElement('p', 'ta-empty-text', message))
  const entrants = card.querySelector('[data-ta-entrants]')
  if (entrants) entrants.textContent = ''
}

function renderCourseCard(card: HTMLElement, summary: CourseSummary | null) {
  const record = card.querySelector('[data-ta-record]')
  const entrants = card.querySelector('[data-ta-entrants]')
  if (!record || !entrants) return
  entrants.textContent = `参加者 ${summary?.entrants ?? 0} 人`
  const top = summary?.top
  if (!top) {
    record.replaceChildren(createElement('p', 'ta-empty-text', MESSAGE_EMPTY))
    return
  }
  const player = createElement('div', 'ta-record-player')
  player.append(
    createHeadIcon(top.skin),
    createElement('span', 'ta-record-name', top.name),
  )
  record.replaceChildren(
    createElement('p', 'ta-record-label', '総合 1 位'),
    player,
    createElement('p', 'ta-record-time', formatTime(top.totalMs)),
  )
}

export function initTimeAttackList(root: HTMLElement) {
  const cards = new Map<string, HTMLElement>()
  root.querySelectorAll<HTMLElement>('[data-ta-course]').forEach((card) => {
    const id = card.dataset.courseId ?? ''
    if (isTimeAttackCourseId(id)) cards.set(id, card)
  })
  if (cards.size > 0) void loadCourseList(cards)
}

async function loadCourseList(cards: Map<string, HTMLElement>) {
  try {
    const { status, body } = await requestJson('/api/time-attack/courses')
    if (status !== 200) throw new Error('unexpected status')
    const summaries = new Map<string, CourseSummary>()
    for (const summary of parseCourseList(body)) {
      summaries.set(summary.id, summary)
    }
    cards.forEach((card, id) => {
      renderCourseCard(card, summaries.get(id) ?? null)
    })
  } catch {
    cards.forEach((card) => setCardMessage(card, MESSAGE_UNAVAILABLE))
  }
}

export function initTimeAttackCourse(root: HTMLElement) {
  const id = root.dataset.courseId ?? ''
  const query = <T extends HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!
  const status = query('[data-ta-status]')
  const rankingWrap = query('[data-ta-ranking-wrap]')
  const rankingBody = query('[data-ta-ranking]')
  const segmentsWrap = query('[data-ta-segments-wrap]')
  const segmentsBody = query('[data-ta-segments]')
  const playerPanel = query('[data-ta-player-panel]')
  const playerTitle = query('[data-ta-player-title]')
  const playerSummary = query('[data-ta-player-summary]')
  const playerBody = query('[data-ta-player]')

  const showStatus = (message: string) => {
    status.textContent = message
    status.hidden = message === ''
  }
  const showTables = (visible: boolean) => {
    rankingWrap.hidden = !visible
    segmentsWrap.hidden = !visible
    playerPanel.hidden = true
  }

  const renderDetail = (data: CourseDetail) => {
    const { segments } = data.course
    const records = new Map<number, SegmentRecord>()
    for (const record of data.segmentRecords) {
      records.set(record.segment, record)
    }
    const rows: HTMLTableRowElement[] = []
    const buttons: HTMLButtonElement[] = []

    const renderPlayer = (index: number) => {
      const row = data.ranking[index]
      if (!row) return
      const best = hasOwn(data.playerSegments, row.uuid)
        ? data.playerSegments[row.uuid]
        : []
      playerTitle.textContent = `${row.name} の区間記録`
      playerSummary.textContent = `総合 ${row.rank} 位 ・ 総合タイム ${formatTime(row.totalMs)}`
      playerBody.replaceChildren(
        ...Array.from({ length: segments }, (_, position) => {
          const ms = best[position] ?? null
          const record = records.get(position)
          const diff =
            record && ms !== null && record.uuid === row.uuid
              ? '区間最速'
              : formatDiff(ms, record?.ms)
          const tr = createElement('tr')
          tr.append(
            createElement('td', '', segmentLabel(position, segments)),
            createElement('td', 'ta-time', formatTime(ms)),
            createElement('td', 'ta-diff', diff),
          )
          return tr
        }),
      )
      playerPanel.hidden = false
    }

    const choosePlayer = (index: number) => {
      buttons.forEach((button, position) => {
        button.setAttribute('aria-pressed', String(position === index))
      })
      rows.forEach((row, position) => {
        row.classList.toggle('is-selected', position === index)
      })
      renderPlayer(index)
    }

    rankingBody.replaceChildren(
      ...data.ranking.map((row, index) => {
        const button = createElement('button', 'ta-player')
        button.type = 'button'
        button.setAttribute('aria-pressed', 'false')
        button.append(
          createHeadIcon(row.skin),
          createElement('span', 'ta-player-name', row.name),
        )
        button.addEventListener('click', () => choosePlayer(index))
        buttons.push(button)

        const tr = createElement('tr')
        const player = createElement('td')
        player.append(button)
        tr.append(
          createElement('td', 'ta-rank', String(row.rank)),
          player,
          createElement('td', 'ta-time', formatTime(row.totalMs)),
          createElement('td', 'ta-date', formatRecordDate(row.recordedAt)),
        )
        rows.push(tr)
        return tr
      }),
    )

    segmentsBody.replaceChildren(
      ...Array.from({ length: segments }, (_, index) => {
        const record = records.get(index)
        const holder = createElement('td')
        if (record) {
          holder.append(
            createHeadIcon(record.skin),
            createElement('span', 'ta-player-name', record.name ?? EMPTY_VALUE),
          )
        } else {
          holder.textContent = EMPTY_VALUE
        }
        const tr = createElement('tr')
        tr.append(
          createElement('td', '', segmentLabel(index, segments)),
          createElement('td', 'ta-time', formatTime(record?.ms)),
          holder,
        )
        return tr
      }),
    )

    showTables(true)
    showStatus('')
  }

  const load = async () => {
    try {
      const response = await requestJson(courseDetailUrl(id))
      // 未知の ID は、記録がまだ送られていない公開コースとして扱う。
      if (response.status === 404) {
        showTables(false)
        showStatus(MESSAGE_EMPTY)
        return
      }
      if (response.status !== 200) throw new Error('unexpected status')
      const data = parseCourseDetail(response.body)
      if (data.ranking.length === 0) {
        showTables(false)
        showStatus(MESSAGE_EMPTY)
        return
      }
      renderDetail(data)
    } catch {
      showTables(false)
      showStatus(MESSAGE_UNAVAILABLE)
    }
  }

  if (!isTimeAttackCourseId(id)) {
    showTables(false)
    showStatus(MESSAGE_UNAVAILABLE)
    return
  }
  void load()
}

// トップページの「サーバーでのレース記録」。記録のある登録コースから 1 件を選び、総合の上位 5 件を表示する。
// 取得の失敗、表示できるコースがない、記録が空のときは、セクションごと非表示にする。
export function initHomeRaceRecords(root: HTMLElement) {
  const catalog = parseRaceRecordCatalog(root.dataset.courses).filter(
    (course) => isTimeAttackCourseId(course.id),
  )
  if (catalog.length === 0) {
    root.hidden = true
    return
  }
  void loadHomeRaceRecord(root, catalog)
}

async function loadHomeRaceRecord(
  root: HTMLElement,
  catalog: RaceRecordCourse[],
) {
  try {
    const list = await requestJson('/api/time-attack/courses')
    if (list.status !== 200) throw new Error('unexpected status')
    const course = pickRandomCourse(
      selectRaceRecordCourses(catalog, parseCourseList(list.body)),
    )
    if (!course) {
      root.hidden = true
      return
    }
    const detail = await requestJson(courseDetailUrl(course.id))
    if (detail.status !== 200) throw new Error('unexpected status')
    const { ranking } = parseCourseDetail(detail.body)
    if (ranking.length === 0) {
      root.hidden = true
      return
    }
    renderHomeRaceRecord(root, course, ranking)
  } catch {
    root.hidden = true
  }
}

function renderHomeRaceRecord(
  root: HTMLElement,
  course: RaceRecordCourse,
  ranking: RankingRow[],
) {
  const query = <T extends HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!
  const rows = Array.from({ length: RACE_RECORD_ROWS }, (_, index) => {
    const row: RankingRow | undefined = ranking[index]
    const tr = createElement('tr')
    if (!row) {
      // 5 人未満のときは空いた行を「-」で埋める。順位は位置をそのまま示す。
      tr.append(
        createElement('td', 'rr-rank', String(index + 1)),
        createElement('td', '', '-'),
        createElement('td', 'rr-time', '-'),
        createElement('td', 'rr-date', '-'),
      )
      return tr
    }
    const player = createElement('span', 'rr-player')
    player.append(
      createHeadIcon(row.skin),
      createElement('span', 'rr-name', row.name),
    )
    const playerCell = createElement('td')
    playerCell.append(player)
    tr.append(
      createElement('td', 'rr-rank', String(row.rank)),
      playerCell,
      createElement('td', 'rr-time', formatTime(row.totalMs)),
      createElement('td', 'rr-date', formatRecordDate(row.recordedAt)),
    )
    return tr
  })
  query('[data-race-ranking]').replaceChildren(...rows)
  query('[data-race-course]').textContent = course.name
  query<HTMLAnchorElement>('[data-race-detail]').href =
    `/time-attack/${encodeURIComponent(course.id)}/`
  query('[data-race-status]').hidden = true
  query('[data-race-body]').hidden = false
  root.setAttribute('aria-busy', 'false')
}
