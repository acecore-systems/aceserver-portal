// トップページの「サーバーでのレース記録」の選択ロジック。DOM と通信を持たない純粋関数だけを置く。
// 描画と取得は time-attack.ts の initHomeRaceRecords が担当する。
export const RACE_RECORD_ROWS = 5

export interface RaceRecordCourse {
  id: string
  name: string
}

// 埋め込み属性の JSON を読む。JSON として壊れている場合や形式が違う場合は、空の一覧にする。
export function parseRaceRecordCatalog(
  text: string | undefined,
): RaceRecordCourse[] {
  if (!text) return []
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return []
  }
  if (!Array.isArray(value)) return []
  return value.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return []
    const { id, name } = item as { id?: unknown; name?: unknown }
    return typeof id === 'string' && typeof name === 'string'
      ? [{ id, name }]
      : []
  })
}

// 登録済みコースのうち、記録が 1 件以上あるものだけを残す。登録順を保つ。
export function selectRaceRecordCourses(
  catalog: readonly RaceRecordCourse[],
  summaries: readonly { id: string; top: unknown }[],
): RaceRecordCourse[] {
  const recorded = new Set(
    summaries
      .filter((summary) => summary.top !== null)
      .map((summary) => summary.id),
  )
  return catalog.filter((course) => recorded.has(course.id))
}

// 候補から 1 件をランダムに選ぶ。random は [0, 1) の値を返す。候補がなければ undefined。
export function pickRandomCourse<T>(
  candidates: readonly T[],
  random: () => number = Math.random,
): T | undefined {
  if (candidates.length === 0) return undefined
  const index = Math.floor(random() * candidates.length)
  return candidates[Math.min(candidates.length - 1, Math.max(0, index))]
}
