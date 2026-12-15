// タイムアタックの表示用の純粋関数。入力は docs/time-attack.md の契約どおり、
// 記録タイムは整数ミリ秒、記録日時は UNIX ミリ秒とする。
const HOUR_MS = 3_600_000
const MINUTE_MS = 60_000
const SECOND_MS = 1_000
const EMPTY_VALUE = '—'
const SKIN_HASH = /^[0-9a-f]{32,64}$/u

export const DEFAULT_HEAD_SRC = '/time-attack/default-head.svg'

const pad = (value: number, length: number) =>
  String(value).padStart(length, '0')

const dateFormatter = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

// 1 時間未満は m:ss.mmm、1 時間以上は h:mm:ss.mmm。欠損や不正値は「—」。
export function formatTime(ms: number | null | undefined): string {
  if (!isNonNegativeInteger(ms)) return EMPTY_VALUE
  const hours = Math.floor(ms / HOUR_MS)
  const minutes = Math.floor((ms % HOUR_MS) / MINUTE_MS)
  const seconds = Math.floor((ms % MINUTE_MS) / SECOND_MS)
  const rest = `${pad(seconds, 2)}.${pad(ms % SECOND_MS, 3)}`
  return hours > 0
    ? `${hours}:${pad(minutes, 2)}:${rest}`
    : `${minutes}:${rest}`
}

// 区間ベストと区間最速の差。プレイヤーが遅い場合は +、速い場合は - を付ける。
export function formatDiff(
  playerMs: number | null | undefined,
  recordMs: number | null | undefined,
): string {
  if (!isNonNegativeInteger(playerMs) || !isNonNegativeInteger(recordMs)) {
    return EMPTY_VALUE
  }
  const diff = playerMs - recordMs
  return `${diff < 0 ? '-' : '+'}${formatTime(Math.abs(diff))}`
}

// WR 推移の前 WR との差（ミリ秒、負数 = 短縮）を「-0.123 秒」の形式にする。最初の行（null）は「—」。
export function formatWrDiff(diffMs: number | null | undefined): string {
  if (typeof diffMs !== 'number' || !Number.isSafeInteger(diffMs)) {
    return EMPTY_VALUE
  }
  const sign = diffMs < 0 ? '-' : diffMs > 0 ? '+' : ''
  const absolute = Math.abs(diffMs)
  const seconds = Math.floor(absolute / SECOND_MS)
  return `${sign}${seconds}.${pad(absolute % SECOND_MS, 3)} 秒`
}

export function formatRecordDate(unixMs: number | null | undefined): string {
  if (!isNonNegativeInteger(unixMs)) return EMPTY_VALUE
  return dateFormatter.format(new Date(unixMs))
}

// 区間 0 は計測開始 → CP1、最後の区間は CP → GOAL（契約の「区間」の定義）。
export function segmentLabel(index: number, count: number): string {
  if (count <= 1) return '計測開始 → GOAL'
  if (index === 0) return '計測開始 → CP1'
  if (index === count - 1) return `CP${index} → GOAL`
  return `CP${index} → CP${index + 1}`
}

// skin は textures.minecraft.net の hash。形式に合わない値は既定アイコンにする。
export function headIconSrc(skin: string | null | undefined): string {
  return typeof skin === 'string' && SKIN_HASH.test(skin)
    ? `/api/time-attack/head/${skin}.png`
    : DEFAULT_HEAD_SRC
}

// 空行で段落を分ける。段落内の改行は保持し、HTML としては解釈しない。
export function splitParagraphs(text: string): string[] {
  return text
    .replace(/\r\n?/gu, '\n')
    .split(/\n[ \t]*\n/u)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0)
}

// ヒーローの導入文。先頭段落を 1 行にまとめ、長い場合は省略記号を付ける。
export function leadText(text: string, maxLength = 120): string {
  const [first = ''] = splitParagraphs(text)
  const normalized = first.replace(/\s*\n\s*/gu, ' ')
  const characters = Array.from(normalized)
  return characters.length > maxLength
    ? `${characters
        .slice(0, maxLength - 1)
        .join('')
        .trimEnd()}…`
    : normalized
}
