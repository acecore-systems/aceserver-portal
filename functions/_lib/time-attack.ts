import { z } from 'zod'
import { isTimeAttackCourseId } from '../../src/data/time-attack-id.ts'

// docs/time-attack.md is the contract. Keep these limits in sync with migrations/time-attack.
export type TimeAttackEnv = Env & {
  TIME_ATTACK_WEBHOOK_SECRET?: string
}

export const TIME_ATTACK_MAX_BODY_BYTES = 512 * 1024
export const TIME_ATTACK_MAX_COURSES = 50
export const TIME_ATTACK_MAX_MS = 86_400_000
export const TIME_ATTACK_MAX_WR_HISTORY = 1000
export const SKIN_HASH_PATTERN = /^[0-9a-f]{32,64}$/
export const TIME_ATTACK_READ_HEADERS = {
  'Cache-Control': 'public, max-age=15',
}

const MAX_LAPS = 1000
const MAX_CHECKPOINTS = 1000
const SIGNATURE_WINDOW_SECONDS = 300
const CHUNK_ROWS = 200
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const encoder = new TextEncoder()

export function timeAttackJson(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  })
}

// The generated type narrows the flag to "false" while it is off in every environment.
export function timeAttackEnabled(env: TimeAttackEnv): boolean {
  return String(env.TIME_ATTACK_ENABLED) === 'true'
}

// Bounds the real stream, so chunked bodies without Content-Length are limited too.
// Returns null when the body is larger than limit.
export async function readBoundedBytes(
  stream: ReadableStream<Uint8Array> | null,
  limit: number,
): Promise<Uint8Array | null> {
  if (!stream) return new Uint8Array(0)
  const reader = stream.getReader()
  const parts: Uint8Array[] = []
  let length = 0
  try {
    while (true) {
      const next = await reader.read()
      if (next.done) break
      length += next.value.byteLength
      if (length > limit) {
        await reader.cancel()
        return null
      }
      parts.push(next.value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(length)
  let offset = 0
  for (const part of parts) {
    bytes.set(part, offset)
    offset += part.byteLength
  }
  return bytes
}

export async function readRequestBody(
  request: Request,
  limit: number,
): Promise<Uint8Array | null> {
  const declared = request.headers.get('content-length')
  if (declared !== null && /^\d+$/.test(declared) && Number(declared) > limit)
    return null
  return readBoundedBytes(request.body, limit)
}

export function timestampWithinWindow(timestamp: string, now: number): boolean {
  if (!/^\d{1,15}$/.test(timestamp)) return false
  return Math.abs(Number(timestamp) - now) <= SIGNATURE_WINDOW_SECONDS
}

// Signed message is "v1:" + timestamp + "." + the raw body bytes.
export async function webhookSignature(
  secret: string,
  timestamp: string,
  body: Uint8Array,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const prefix = encoder.encode(`v1:${timestamp}.`)
  const message = new Uint8Array(prefix.length + body.length)
  message.set(prefix)
  message.set(body, prefix.length)
  const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, message))
  return (
    'v1=' + Array.from(digest, (v) => v.toString(16).padStart(2, '0')).join('')
  )
}

// Compares equal-length strings without returning at the first mismatch.
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let difference = 0
  for (let i = 0; i < a.length; i++)
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return difference === 0
}

export async function verifyWebhookSignature(
  secret: string,
  timestamp: string,
  body: Uint8Array,
  header: string | null,
): Promise<boolean> {
  if (!header || !/^v1=[0-9a-f]{64}$/.test(header)) return false
  return constantTimeEqual(
    await webhookSignature(secret, timestamp, body),
    header,
  )
}

const courseId = z
  .string()
  .refine((value) => isTimeAttackCourseId(value), 'invalid course id')
const uuid = z.string().regex(UUID_PATTERN)
const skinHash = z.string().regex(SKIN_HASH_PATTERN)
const playerName = z.string().refine((value) => {
  const length = Array.from(value).length
  return length >= 1 && length <= 16
}, 'invalid name')
const lapCount = z.number().int().min(1).max(MAX_LAPS)
const checkpointCount = z.number().int().min(0).max(MAX_CHECKPOINTS)
const milliseconds = z.number().int().min(1).max(TIME_ATTACK_MAX_MS)
const epochMilliseconds = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)

const recordSchema = z
  .object({
    uuid,
    name: playerName,
    laps: lapCount,
    totalMs: milliseconds,
    recordedAt: epochMilliseconds,
    skin: skinHash.nullable(),
  })
  .strict()
const segmentBestSchema = z
  .object({
    uuid,
    segment: checkpointCount,
    ms: milliseconds,
  })
  .strict()

const wrHistoryEntrySchema = z
  .object({
    uuid,
    name: playerName,
    laps: lapCount,
    totalMs: milliseconds,
    achievedAt: epochMilliseconds,
  })
  .strict()

const courseFields = z.object({
  mode: z.enum(['TIME_ATTACK', 'RACE']),
  laps: lapCount,
  checkpoints: checkpointCount,
  orderedCheckpoints: z.boolean(),
  records: z.array(recordSchema),
  segmentBests: z.array(segmentBestSchema),
})
const activeCourseSchema = courseFields
  .extend({
    id: courseId,
    deleted: z.literal(false),
    // Optional on the wire; an omitted list replaces the stored history with nothing.
    wrHistory: z
      .array(wrHistoryEntrySchema)
      .max(TIME_ATTACK_MAX_WR_HISTORY)
      .optional(),
  })
  .strict()
// A deleted course is only its id and the flag; the plugin omits every other field.
const deletedCourseSchema = z
  .object({ id: courseId, deleted: z.literal(true) })
  .strict()

type ActiveCourse = z.infer<typeof activeCourseSchema>

// Records are keyed by (uuid, laps) and segment bests by (uuid, segment) in D1.
function activeCourseRulesHold(course: ActiveCourse): boolean {
  const recordKeys = new Set(
    course.records.map((record) => `${record.uuid}:${record.laps}`),
  )
  if (recordKeys.size !== course.records.length) return false
  const segmentKeys = new Set(
    course.segmentBests.map((best) => `${best.uuid}:${best.segment}`),
  )
  if (segmentKeys.size !== course.segmentBests.length) return false
  if (course.segmentBests.some((best) => best.segment > course.checkpoints))
    return false
  // The plugin sends no segment bests while checkpoint order is not enforced.
  if (!course.orderedCheckpoints && course.segmentBests.length !== 0)
    return false
  const history = course.wrHistory ?? []
  // achievedAt must not decrease. Equal values are allowed, but (laps, achievedAt, uuid) is the key.
  for (let i = 1; i < history.length; i++)
    if (history[i].achievedAt < history[i - 1].achievedAt) return false
  const historyKeys = new Set(
    history.map((entry) => `${entry.laps}:${entry.achievedAt}:${entry.uuid}`),
  )
  return historyKeys.size === history.length
}

const courseSchema = z
  .union([activeCourseSchema, deletedCourseSchema])
  .refine(
    (course) => (course.deleted ? true : activeCourseRulesHold(course)),
    'invalid course',
  )

export const snapshotSchema = z
  .object({
    version: z.literal(1),
    generatedAt: epochMilliseconds,
    courses: z.array(courseSchema).min(1).max(TIME_ATTACK_MAX_COURSES),
  })
  .strict()
  .refine(
    (snapshot) =>
      new Set(snapshot.courses.map((course) => course.id)).size ===
      snapshot.courses.length,
    'duplicate course',
  )

export type TimeAttackSnapshot = z.infer<typeof snapshotSchema>
export type TimeAttackCourse = TimeAttackSnapshot['courses'][number]

export function parseSnapshot(input: unknown): TimeAttackSnapshot | null {
  const parsed = snapshotSchema.safeParse(input)
  return parsed.success ? parsed.data : null
}

export type TimeAttackApplyResult = { applied: string[]; skipped: string[] }

const CURRENT_GENERATION =
  'EXISTS (SELECT 1 FROM time_attack_courses AS course WHERE course.id = ? AND course.generated_at = ?)'

function chunks<T>(rows: T[]): T[][] {
  const result: T[][] = []
  for (let i = 0; i < rows.length; i += CHUNK_ROWS)
    result.push(rows.slice(i, i + CHUNK_ROWS))
  return result
}

// Every statement of one course runs in one D1 batch (one transaction). The guard in
// CURRENT_GENERATION keeps a concurrently newer snapshot from being overwritten, even if
// two requests race past the pre-read.
function courseStatements(
  db: D1Database,
  course: TimeAttackCourse,
  generatedAt: number,
  now: number,
): D1PreparedStatement[] {
  if (course.deleted) {
    return [
      db
        .prepare(
          `INSERT INTO time_attack_courses (id, generated_at, updated_at, deleted) VALUES (?, ?, ?, 1)
ON CONFLICT (id) DO UPDATE SET deleted = 1, generated_at = excluded.generated_at, updated_at = excluded.updated_at
WHERE excluded.generated_at > time_attack_courses.generated_at`,
        )
        .bind(course.id, generatedAt, now),
      db
        .prepare(
          `DELETE FROM time_attack_records WHERE course_id = ? AND ${CURRENT_GENERATION}`,
        )
        .bind(course.id, course.id, generatedAt),
      db
        .prepare(
          `DELETE FROM time_attack_segment_bests WHERE course_id = ? AND ${CURRENT_GENERATION}`,
        )
        .bind(course.id, course.id, generatedAt),
      db
        .prepare(
          `DELETE FROM time_attack_wr_history WHERE course_id = ? AND ${CURRENT_GENERATION}`,
        )
        .bind(course.id, course.id, generatedAt),
    ]
  }
  const statements = [
    db
      .prepare(
        `INSERT INTO time_attack_courses (id, mode, laps, checkpoints, ordered_checkpoints, generated_at, updated_at, deleted)
VALUES (?, ?, ?, ?, ?, ?, ?, 0)
ON CONFLICT (id) DO UPDATE SET mode = excluded.mode, laps = excluded.laps, checkpoints = excluded.checkpoints,
  ordered_checkpoints = excluded.ordered_checkpoints, generated_at = excluded.generated_at,
  updated_at = excluded.updated_at, deleted = 0
WHERE excluded.generated_at > time_attack_courses.generated_at`,
      )
      .bind(
        course.id,
        course.mode,
        course.laps,
        course.checkpoints,
        course.orderedCheckpoints ? 1 : 0,
        generatedAt,
        now,
      ),
    db
      .prepare(
        `DELETE FROM time_attack_records WHERE course_id = ? AND ${CURRENT_GENERATION}`,
      )
      .bind(course.id, course.id, generatedAt),
    db
      .prepare(
        `DELETE FROM time_attack_segment_bests WHERE course_id = ? AND ${CURRENT_GENERATION}`,
      )
      .bind(course.id, course.id, generatedAt),
    db
      .prepare(
        `DELETE FROM time_attack_wr_history WHERE course_id = ? AND ${CURRENT_GENERATION}`,
      )
      .bind(course.id, course.id, generatedAt),
  ]
  for (const chunk of chunks(course.records))
    statements.push(
      db
        .prepare(
          `INSERT INTO time_attack_records (course_id, uuid, laps, name, total_ms, recorded_at, skin)
SELECT ?, json_extract(value, '$.uuid'), json_extract(value, '$.laps'), json_extract(value, '$.name'),
  json_extract(value, '$.totalMs'), json_extract(value, '$.recordedAt'), json_extract(value, '$.skin')
FROM json_each(?) WHERE ${CURRENT_GENERATION}`,
        )
        .bind(course.id, JSON.stringify(chunk), course.id, generatedAt),
    )
  for (const chunk of chunks(course.segmentBests))
    statements.push(
      db
        .prepare(
          `INSERT INTO time_attack_segment_bests (course_id, uuid, segment, ms)
SELECT ?, json_extract(value, '$.uuid'), json_extract(value, '$.segment'), json_extract(value, '$.ms')
FROM json_each(?) WHERE ${CURRENT_GENERATION}`,
        )
        .bind(course.id, JSON.stringify(chunk), course.id, generatedAt),
    )
  for (const chunk of chunks(course.wrHistory ?? []))
    statements.push(
      db
        .prepare(
          `INSERT INTO time_attack_wr_history (course_id, laps, achieved_at, uuid, name, total_ms)
SELECT ?, json_extract(value, '$.laps'), json_extract(value, '$.achievedAt'), json_extract(value, '$.uuid'),
  json_extract(value, '$.name'), json_extract(value, '$.totalMs')
FROM json_each(?) WHERE ${CURRENT_GENERATION}`,
        )
        .bind(course.id, JSON.stringify(chunk), course.id, generatedAt),
    )
  return statements
}

export async function applySnapshot(
  db: D1Database,
  snapshot: TimeAttackSnapshot,
  now: number,
): Promise<TimeAttackApplyResult> {
  const ids = snapshot.courses.map((course) => course.id)
  const stored = await db
    .prepare(
      `SELECT id, generated_at FROM time_attack_courses WHERE id IN (${ids.map(() => '?').join(', ')})`,
    )
    .bind(...ids)
    .all<{ id: string; generated_at: number }>()
  const storedAt = new Map(
    stored.results.map((row) => [row.id, row.generated_at]),
  )
  const applied: string[] = []
  const skipped: string[] = []
  for (const course of snapshot.courses) {
    const last = storedAt.get(course.id)
    // Equal or older snapshots are skipped, including the deleted tombstone's generatedAt.
    if (last !== undefined && snapshot.generatedAt <= last) {
      skipped.push(course.id)
      continue
    }
    await db.batch(courseStatements(db, course, snapshot.generatedAt, now))
    applied.push(course.id)
  }
  return { applied, skipped }
}

function webhookError(error: string, status: number) {
  return timeAttackJson({ ok: false, error }, status)
}

export async function handleTimeAttackWebhook(
  request: Request,
  env: TimeAttackEnv,
  now = Math.floor(Date.now() / 1000),
): Promise<Response> {
  const secret = env.TIME_ATTACK_WEBHOOK_SECRET
  if (!timeAttackEnabled(env) || !secret) return webhookError('disabled', 503)
  const timestamp = request.headers.get('x-timeattack-timestamp') ?? ''
  if (!timestampWithinWindow(timestamp, now))
    return webhookError('invalid_timestamp', 401)
  try {
    const body = await readRequestBody(request, TIME_ATTACK_MAX_BODY_BYTES)
    if (!body) return webhookError('payload_too_large', 413)
    const valid = await verifyWebhookSignature(
      secret,
      timestamp,
      body,
      request.headers.get('x-timeattack-signature'),
    )
    if (!valid) return webhookError('invalid_signature', 401)
    let input: unknown
    try {
      input = JSON.parse(
        new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(
          body,
        ),
      )
    } catch {
      return webhookError('invalid_payload', 400)
    }
    const snapshot = parseSnapshot(input)
    if (!snapshot) return webhookError('invalid_payload', 400)
    const result = await applySnapshot(
      env.SEARCH_RATE_LIMIT_DB,
      snapshot,
      Date.now(),
    )
    return timeAttackJson({ ok: true, ...result })
  } catch {
    // Storage failures are retryable for the plugin; details stay out of the response.
    return webhookError('unavailable', 503)
  }
}

type CourseListRow = {
  id: string
  laps: number
  checkpoints: number
  updated_at: number
}
type RecordRow = {
  uuid: string
  name: string
  total_ms: number
  recorded_at: number
  skin: string | null
}
type CourseListRecordRow = RecordRow & { course_id: string }
type CourseDetailRow = {
  id: string
  mode: string
  laps: number
  checkpoints: number
  ordered_checkpoints: number
  updated_at: number
}
type SegmentRow = { uuid: string; segment: number; ms: number }
type WrHistoryRow = {
  achieved_at: number
  total_ms: number
  uuid: string
  name: string
}
type SkinRow = { uuid: string; skin: string | null }

function recordView(row: RecordRow) {
  return {
    uuid: row.uuid,
    name: row.name,
    totalMs: row.total_ms,
    recordedAt: row.recorded_at,
    skin: row.skin,
  }
}

// Rows arrive sorted by time, so the first row of each course is its top record.
export function buildCourseList(
  courses: CourseListRow[],
  records: CourseListRecordRow[],
) {
  const byCourse = new Map<string, RecordRow[]>()
  for (const record of records) {
    const list = byCourse.get(record.course_id)
    if (list) list.push(record)
    else byCourse.set(record.course_id, [record])
  }
  return {
    courses: courses.map((course) => {
      const rows = byCourse.get(course.id) ?? []
      const top = rows[0]
      return {
        id: course.id,
        laps: course.laps,
        segments: course.checkpoints + 1,
        entrants: rows.length,
        updatedAt: course.updated_at,
        top: top ? recordView(top) : null,
      }
    }),
  }
}

export async function readCourseList(db: D1Database) {
  const [courses, records] = await db.batch([
    db.prepare(
      'SELECT id, laps, checkpoints, updated_at FROM time_attack_courses WHERE deleted = 0 ORDER BY id',
    ),
    db.prepare(
      `SELECT r.course_id, r.uuid, r.name, r.total_ms, r.recorded_at, r.skin
FROM time_attack_records AS r
JOIN time_attack_courses AS c ON c.id = r.course_id AND c.deleted = 0 AND c.laps = r.laps
ORDER BY r.course_id, r.total_ms, r.recorded_at, r.uuid`,
    ),
  ])
  return buildCourseList(
    courses.results as CourseListRow[],
    records.results as CourseListRecordRow[],
  )
}

// Ranks are competition ranks (1, 1, 3). Records are already sorted by time, then recordedAt, then uuid.
// Segment ties go to the player ranked higher, and players outside the ranking come last.
export function buildCourseDetail(
  course: CourseDetailRow,
  records: RecordRow[],
  bests: SegmentRow[],
  history: WrHistoryRow[],
  skins: SkinRow[],
) {
  const segments = course.checkpoints + 1
  let rank = 0
  let previous = -1
  const ranking = records.map((record, index) => {
    if (record.total_ms !== previous) {
      rank = index + 1
      previous = record.total_ms
    }
    return { rank, ...recordView(record) }
  })
  const position = new Map(ranking.map((entry, index) => [entry.uuid, index]))
  const profile = new Map(ranking.map((entry) => [entry.uuid, entry]))
  const order = (uuid: string) => position.get(uuid) ?? Number.MAX_SAFE_INTEGER
  const compare = (a: SegmentRow, b: SegmentRow) =>
    a.ms - b.ms ||
    order(a.uuid) - order(b.uuid) ||
    (a.uuid < b.uuid ? -1 : a.uuid > b.uuid ? 1 : 0)

  const segmentBest = new Map<number, SegmentRow>()
  for (const row of bests) {
    const current = segmentBest.get(row.segment)
    if (!current || compare(row, current) < 0) segmentBest.set(row.segment, row)
  }
  const segmentRecords = [...segmentBest.entries()]
    .sort(([a], [b]) => a - b)
    .map(([segment, row]) => {
      const player = profile.get(row.uuid)
      return {
        segment,
        ms: row.ms,
        uuid: row.uuid,
        name: player?.name ?? null,
        skin: player?.skin ?? null,
      }
    })

  // Includes players who are outside the current ranking, so their segments stay visible.
  const playerSegments = new Map<string, (number | null)[]>()
  for (const row of bests) {
    let list = playerSegments.get(row.uuid)
    if (!list) {
      list = Array.from({ length: segments }, () => null)
      playerSegments.set(row.uuid, list)
    }
    if (row.segment < segments) list[row.segment] = row.ms
  }

  return {
    course: {
      id: course.id,
      mode: course.mode,
      laps: course.laps,
      segments,
      orderedCheckpoints: course.ordered_checkpoints === 1,
      updatedAt: course.updated_at,
    },
    ranking,
    segmentRecords,
    playerSegments: Object.fromEntries(playerSegments),
    wrHistory: buildWrHistory(history, skins),
  }
}

// The skin comes from the most recent record of the player in any lap count (null when there is none).
// diffMs is measured against the previous row of the same lap count; negative means a faster time.
function buildWrHistory(history: WrHistoryRow[], skins: SkinRow[]) {
  const latestSkin = new Map<string, string | null>()
  for (const row of skins)
    if (!latestSkin.has(row.uuid)) latestSkin.set(row.uuid, row.skin)
  const entries: {
    achievedAt: number
    totalMs: number
    uuid: string
    name: string
    skin: string | null
    diffMs: number | null
  }[] = []
  for (const row of history) {
    const previous = entries.at(-1)?.totalMs
    entries.push({
      achievedAt: row.achieved_at,
      totalMs: row.total_ms,
      uuid: row.uuid,
      name: row.name,
      skin: latestSkin.get(row.uuid) ?? null,
      diffMs: previous === undefined ? null : row.total_ms - previous,
    })
  }
  return entries
}

export async function readCourseDetail(db: D1Database, id: string) {
  const course = await db
    .prepare(
      'SELECT id, mode, laps, checkpoints, ordered_checkpoints, updated_at FROM time_attack_courses WHERE id = ? AND deleted = 0',
    )
    .bind(id)
    .first<CourseDetailRow>()
  if (!course) return null
  const [records, bests, history, skins] = await db.batch([
    db
      .prepare(
        'SELECT uuid, name, total_ms, recorded_at, skin FROM time_attack_records WHERE course_id = ? AND laps = ? ORDER BY total_ms, recorded_at, uuid',
      )
      .bind(id, course.laps),
    db
      .prepare(
        'SELECT uuid, segment, ms FROM time_attack_segment_bests WHERE course_id = ?',
      )
      .bind(id),
    db
      .prepare(
        'SELECT achieved_at, total_ms, uuid, name FROM time_attack_wr_history WHERE course_id = ? AND laps = ? ORDER BY achieved_at, total_ms, uuid',
      )
      .bind(id, course.laps),
    db
      .prepare(
        'SELECT uuid, skin FROM time_attack_records WHERE course_id = ? ORDER BY recorded_at DESC, laps DESC',
      )
      .bind(id),
  ])
  return buildCourseDetail(
    course,
    records.results as RecordRow[],
    bests.results as SegmentRow[],
    history.results as WrHistoryRow[],
    skins.results as SkinRow[],
  )
}
