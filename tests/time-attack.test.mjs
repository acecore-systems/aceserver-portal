import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { decode, encode } from 'fast-png'
import { onRequest as webhookHandler } from '../functions/api/time-attack/webhook.ts'
import { onRequest as courseListHandler } from '../functions/api/time-attack/courses.ts'
import { onRequest as courseHandler } from '../functions/api/time-attack/course.ts'
import { onRequest as headHandler } from '../functions/api/time-attack/head/[file].ts'
import {
  renderHeadPng,
  fetchSkinPng,
} from '../functions/_lib/time-attack-head.ts'
import { TIME_ATTACK_MAX_BODY_BYTES } from '../functions/_lib/time-attack.ts'
import {
  RACE_RECORD_ROWS,
  parseRaceRecordCatalog,
  pickRandomCourse,
  selectRaceRecordCourses,
} from '../src/scripts/home-race-records.ts'

const ORIGIN = 'https://asv.acecore.net'
const SECRET = 'synthetic-time-attack-secret-for-tests-only'
const GENERATED = 1765790000000
const UUID_A = '069a79f4-44e9-4726-a5be-fca90e38aaf5'
const UUID_B = '1b2c3d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d'
const UUID_C = '2c3d4e5f-6071-4b8c-9dae-1f2a3b4c5d6e'
const UUID_D = '3d4e5f60-7182-4c9d-8eaf-2a3b4c5d6e7f'
const UUID_E = '4e5f6071-8293-4dae-9fb0-3b4c5d6e7f80'
const SKIN_A = '0123456789abcdef0123456789abcdef'
const SKIN_A_LATEST = 'e'.repeat(32)
const SKIN_C = '9'.repeat(32)
const encoder = new TextEncoder()

const nowSeconds = () => Math.floor(Date.now() / 1000)
const uuidOf = (index) =>
  `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`

// Minimal D1 stand-in over node:sqlite. batch() runs inside one transaction like D1.
function d1(db) {
  const statement = (sql, args = []) => ({
    sql,
    args,
    bind: (...values) => statement(sql, values),
    first: async (column) => {
      const row = db.prepare(sql).get(...args)
      if (row === undefined) return null
      return column ? row[column] : row
    },
    all: async () => ({
      results: db.prepare(sql).all(...args),
      success: true,
    }),
    run: async () => {
      db.prepare(sql).run(...args)
      return { success: true }
    },
  })
  const execute = (item) => {
    if (/^\s*select\b/i.test(item.sql))
      return db.prepare(item.sql).all(...item.args)
    db.prepare(item.sql).run(...item.args)
    return []
  }
  return {
    prepare: (sql) => statement(sql),
    batch: async (items) => {
      db.exec('BEGIN')
      try {
        const results = items.map((item) => ({
          results: execute(item),
          success: true,
        }))
        db.exec('COMMIT')
        return results
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  }
}

function database() {
  const db = new DatabaseSync(':memory:')
  db.exec(
    readFileSync(
      new URL(
        '../migrations/time-attack/0001_time_attack.sql',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  return db
}

function environment(db, overrides = {}) {
  return {
    TIME_ATTACK_ENABLED: 'true',
    TIME_ATTACK_WEBHOOK_SECRET: SECRET,
    SEARCH_RATE_LIMIT_DB: d1(db),
    ...overrides,
  }
}

function record(uuid, name, totalMs, options = {}) {
  return {
    uuid,
    name,
    laps: 3,
    totalMs,
    recordedAt: 1765789000000,
    skin: null,
    ...options,
  }
}

function course(overrides = {}) {
  return {
    id: 'spring-circuit',
    deleted: false,
    mode: 'TIME_ATTACK',
    laps: 3,
    checkpoints: 2,
    orderedCheckpoints: true,
    records: [record(UUID_A, 'Notch', 83456, { skin: SKIN_A })],
    segmentBests: [{ uuid: UUID_A, segment: 0, ms: 12345 }],
    ...overrides,
  }
}

function snapshot(courses, generatedAt = GENERATED) {
  return { version: 1, generatedAt, courses }
}

// Ranking fixture: B and A tie at 83456 ms (B was recorded first), D is a 2-lap record.
function rankedCourse() {
  return course({
    records: [
      record(UUID_A, 'Notch', 83456, {
        recordedAt: 1765789000000,
        skin: SKIN_A,
      }),
      record(UUID_B, 'Alex', 83456, { recordedAt: 1765788000000 }),
      record(UUID_C, 'Steve', 90000, { recordedAt: 1765787000000 }),
      record(UUID_D, 'Fast', 10000, { laps: 2, recordedAt: 1765786000000 }),
    ],
    segmentBests: [
      { uuid: UUID_A, segment: 0, ms: 12345 },
      { uuid: UUID_A, segment: 2, ms: 20111 },
      { uuid: UUID_B, segment: 0, ms: 12345 },
      { uuid: UUID_C, segment: 1, ms: 15000 },
      { uuid: UUID_C, segment: 2, ms: 22000 },
      { uuid: UUID_E, segment: 1, ms: 14000 },
      { uuid: UUID_E, segment: 2, ms: 20111 },
    ],
  })
}

function signedRequest(
  payload,
  {
    timestamp = nowSeconds(),
    secret = SECRET,
    text,
    body,
    signature,
    headers = {},
    stream,
  } = {},
) {
  // A stream body is only used to exercise the size limit, which runs before the signature check.
  const bytes = body ?? encoder.encode(text ?? JSON.stringify(payload))
  const computed =
    'v1=' +
    createHmac('sha256', secret)
      .update(`v1:${timestamp}.`)
      .update(bytes)
      .digest('hex')
  return new Request(`${ORIGIN}/api/time-attack/webhook`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-timeattack-timestamp': String(timestamp),
      'x-timeattack-signature': signature ?? computed,
      ...headers,
    },
    ...(stream ? { body: stream, duplex: 'half' } : { body: bytes }),
  })
}

const send = (env, request) => webhookHandler({ request, env })
const post = (env, payload, options) =>
  send(env, signedRequest(payload, options))
const readJson = (response) => response.json()

async function getCourses(env) {
  return courseListHandler({
    request: new Request(`${ORIGIN}/api/time-attack/courses`),
    env,
  })
}

async function getCourse(env, id) {
  return courseHandler({
    request: new Request(
      `${ORIGIN}/api/time-attack/course?id=${encodeURIComponent(id)}`,
    ),
    env,
  })
}

// Pixels are RGBA. The face is orange; the hat checkerboard is opaque green on even sums.
function skinPng(width = 64, height = 64, paint = defaultPaint) {
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) data.set(paint(x, y), (y * width + x) * 4)
  return encode({ width, height, channels: 4, depth: 8, data })
}

function defaultPaint(x, y) {
  if (x >= 8 && x < 16 && y >= 8 && y < 16) return [200, 100, 50, 255]
  if (x >= 40 && x < 48 && y >= 8 && y < 16) {
    return (x + y) % 2 === 0 ? [0, 255, 0, 255] : [0, 0, 0, 0]
  }
  return [0, 0, 0, 0]
}

function pixel(image, x, y) {
  const index = (y * image.width + x) * image.channels
  return Array.from(image.data.subarray(index, index + image.channels))
}

async function withMockedFetch(mock, run) {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init })
    return mock(String(url), init)
  }
  try {
    return await run(calls)
  } finally {
    globalThis.fetch = original
  }
}

function fakeCaches() {
  const store = new Map()
  return {
    default: {
      match: async (request) => store.get(request.url)?.clone(),
      put: async (request, response) => {
        store.set(request.url, response)
      },
    },
  }
}

function headRequest(file) {
  return headHandler({
    request: new Request(`${ORIGIN}/api/time-attack/head/${file}`),
    env: environment(database()),
    params: { file },
    waitUntil: () => {},
  })
}

test('signed snapshot is applied and read back with the contract ranking rules', async () => {
  const db = database()
  const env = environment(db)
  const response = await post(env, snapshot([rankedCourse()]))
  assert.equal(response.status, 200)
  assert.deepEqual(await readJson(response), {
    ok: true,
    applied: ['spring-circuit'],
    skipped: [],
  })

  const list = await readJson(await getCourses(env))
  assert.equal(list.courses.length, 1)
  assert.deepEqual(
    {
      id: list.courses[0].id,
      laps: list.courses[0].laps,
      segments: list.courses[0].segments,
      entrants: list.courses[0].entrants,
      top: list.courses[0].top,
    },
    {
      id: 'spring-circuit',
      laps: 3,
      segments: 3,
      entrants: 3,
      top: {
        uuid: UUID_B,
        name: 'Alex',
        totalMs: 83456,
        recordedAt: 1765788000000,
        skin: null,
      },
    },
  )
  assert.equal(typeof list.courses[0].updatedAt, 'number')

  const response2 = await getCourse(env, 'spring-circuit')
  assert.equal(response2.status, 200)
  assert.equal(response2.headers.get('cache-control'), 'public, max-age=15')
  const detail = await readJson(response2)
  assert.equal(detail.course.id, 'spring-circuit')
  assert.equal(detail.course.mode, 'TIME_ATTACK')
  assert.equal(detail.course.laps, 3)
  assert.equal(detail.course.segments, 3)
  assert.equal(detail.course.orderedCheckpoints, true)
  assert.equal(typeof detail.course.updatedAt, 'number')
  // Same time shares a competition rank, ordered by recordedAt. The 2-lap record is excluded.
  assert.deepEqual(
    detail.ranking.map(({ rank, uuid, name, totalMs }) => [
      rank,
      uuid,
      name,
      totalMs,
    ]),
    [
      [1, UUID_B, 'Alex', 83456],
      [1, UUID_A, 'Notch', 83456],
      [3, UUID_C, 'Steve', 90000],
    ],
  )
  assert.equal(detail.ranking[1].skin, SKIN_A)
  // Segment ties go to the higher-ranked player. Unranked players have null names.
  assert.deepEqual(detail.segmentRecords, [
    { segment: 0, ms: 12345, uuid: UUID_B, name: 'Alex', skin: null },
    { segment: 1, ms: 14000, uuid: UUID_E, name: null, skin: null },
    { segment: 2, ms: 20111, uuid: UUID_A, name: 'Notch', skin: SKIN_A },
  ])
  assert.deepEqual(detail.playerSegments, {
    [UUID_A]: [12345, null, 20111],
    [UUID_B]: [12345, null, null],
    [UUID_C]: [null, 15000, 22000],
    [UUID_E]: [null, 14000, 20111],
  })
})

test('a course with no records reports null top and empty rankings', async () => {
  const env = environment(database())
  await post(
    env,
    snapshot([course({ id: 'empty-course', records: [], segmentBests: [] })]),
  )
  const list = await readJson(await getCourses(env))
  assert.deepEqual(
    list.courses.map((item) => [item.id, item.entrants, item.top]),
    [['empty-course', 0, null]],
  )
  const detail = await readJson(await getCourse(env, 'empty-course'))
  assert.deepEqual(detail.ranking, [])
  assert.deepEqual(detail.segmentRecords, [])
  assert.deepEqual(detail.playerSegments, {})
  assert.deepEqual(detail.wrHistory, [])
})

test('wrong secret, tampered bodies and out-of-window timestamps get 401', async () => {
  const db = database()
  const env = environment(db)
  const payload = snapshot([course()])
  const cases = [
    [
      'wrong secret',
      signedRequest(payload, { secret: 'another-secret-value-for-tests' }),
    ],
    [
      'timestamp 301 seconds in the past',
      signedRequest(payload, { timestamp: nowSeconds() - 301 }),
    ],
    [
      'timestamp 301 seconds in the future',
      signedRequest(payload, { timestamp: nowSeconds() + 301 }),
    ],
    [
      'non-decimal timestamp',
      signedRequest(payload, { timestamp: '1765790000.5' }),
    ],
    [
      'missing signature',
      new Request(`${ORIGIN}/api/time-attack/webhook`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-timeattack-timestamp': String(nowSeconds()),
        },
        body: encoder.encode(JSON.stringify(payload)),
      }),
    ],
    [
      'upper-case hex signature',
      signedRequest(payload, {
        signature: 'v1=' + 'A'.repeat(64),
      }),
    ],
  ]
  for (const [label, request] of cases) {
    const response = await send(env, request)
    assert.equal(response.status, 401, label)
    const body = await readJson(response)
    assert.equal(body.ok, false, label)
    assert.match(body.error, /^(invalid_signature|invalid_timestamp)$/, label)
  }
  const tampered = signedRequest(payload)
  const original = await tampered.text()
  const modified = new Request(tampered.url, {
    method: 'POST',
    headers: tampered.headers,
    body: original.replace('"version":1', '"version":1 '),
  })
  assert.equal((await send(env, modified)).status, 401, 'tampered body')
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM time_attack_courses').get().n,
    0,
  )
})

test('stale and equal generatedAt are skipped and a tombstone keeps its generation', async () => {
  const db = database()
  const env = environment(db)
  await post(env, snapshot([rankedCourse()], GENERATED))

  const equal = await readJson(await post(env, snapshot([course()], GENERATED)))
  assert.deepEqual(equal, {
    ok: true,
    applied: [],
    skipped: ['spring-circuit'],
  })
  const older = await readJson(
    await post(env, snapshot([course()], GENERATED - 1)),
  )
  assert.deepEqual(older.skipped, ['spring-circuit'])
  const detail = await readJson(await getCourse(env, 'spring-circuit'))
  assert.equal(detail.ranking.length, 3, 'skipped snapshot changed nothing')

  const deleted = await readJson(
    await post(
      env,
      snapshot([{ id: 'spring-circuit', deleted: true }], GENERATED + 10),
    ),
  )
  assert.deepEqual(deleted.applied, ['spring-circuit'])
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM time_attack_records').get().n,
    0,
  )
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM time_attack_segment_bests').get().n,
    0,
  )
  const row = db
    .prepare(
      'SELECT generated_at, deleted FROM time_attack_courses WHERE id = ?',
    )
    .get('spring-circuit')
  assert.deepEqual({ ...row }, { generated_at: GENERATED + 10, deleted: 1 })
  assert.equal((await getCourse(env, 'spring-circuit')).status, 404)
  assert.equal((await readJson(await getCourses(env))).courses.length, 0)

  // A stale resend of the pre-deletion snapshot must not bring the course back.
  const stale = await readJson(
    await post(env, snapshot([rankedCourse()], GENERATED)),
  )
  assert.deepEqual(stale.skipped, ['spring-circuit'])
  assert.equal((await getCourse(env, 'spring-circuit')).status, 404)

  // A newer full snapshot restores it.
  const restored = await readJson(
    await post(env, snapshot([course()], GENERATED + 20)),
  )
  assert.deepEqual(restored.applied, ['spring-circuit'])
  assert.equal((await getCourse(env, 'spring-circuit')).status, 200)
})

test('invalid payloads are rejected with 400 invalid_payload', async () => {
  const env = environment(database())
  const valid = await post(env, snapshot([rankedCourse()]))
  assert.equal(valid.status, 200)
  const cases = [
    ['invalid JSON', { text: '{"version":1' }],
    ['unsupported version', (s) => (s.version = 2)],
    ['unknown top-level key', (s) => (s.extra = true)],
    ['no courses', (s) => (s.courses = [])],
    [
      '51 courses',
      (s) =>
        (s.courses = Array.from({ length: 51 }, (_, i) =>
          course({ id: `course-${i}` }),
        )),
    ],
    ['duplicate course id', (s) => s.courses.push(course())],
    ['course id with space', (s) => (s.courses[0].id = 'spring circuit')],
    ['course id of 33 characters', (s) => (s.courses[0].id = 'a'.repeat(33))],
    ['negative generatedAt', (s) => (s.generatedAt = -1)],
    ['fractional generatedAt', (s) => (s.generatedAt = 1.5)],
    [
      'deleted course with an unknown key',
      (s) => (s.courses = [{ id: 'old', deleted: true, extra: 1 }]),
    ],
    ['laps 0', (s) => (s.courses[0].laps = 0)],
    ['checkpoints negative', (s) => (s.courses[0].checkpoints = -1)],
    ['unknown mode', (s) => (s.courses[0].mode = 'FREE')],
    [
      'missing orderedCheckpoints',
      (s) => delete s.courses[0].orderedCheckpoints,
    ],
    [
      'record uuid upper-case',
      (s) => (s.courses[0].records[0].uuid = UUID_A.toUpperCase()),
    ],
    [
      'record name of 17 characters',
      (s) => (s.courses[0].records[0].name = 'a'.repeat(17)),
    ],
    ['record name empty', (s) => (s.courses[0].records[0].name = '')],
    [
      'record name of 17 code points made of surrogate pairs',
      (s) => (s.courses[0].records[0].name = '𠀀'.repeat(17)),
    ],
    ['totalMs 0', (s) => (s.courses[0].records[0].totalMs = 0)],
    [
      'totalMs over one day',
      (s) => (s.courses[0].records[0].totalMs = 86_400_001),
    ],
    ['totalMs fractional', (s) => (s.courses[0].records[0].totalMs = 1.5)],
    [
      'skin upper-case hex',
      (s) => (s.courses[0].records[0].skin = SKIN_A.toUpperCase()),
    ],
    [
      'skin of 31 characters',
      (s) => (s.courses[0].records[0].skin = 'a'.repeat(31)),
    ],
    ['skin key missing', (s) => delete s.courses[0].records[0].skin],
    [
      'duplicate record for the same laps',
      (s) => s.courses[0].records.push(record(UUID_A, 'Dup', 90000)),
    ],
    [
      'segment beyond the last checkpoint',
      (s) => (s.courses[0].segmentBests[0].segment = 3),
    ],
    [
      'duplicate segment best',
      (s) =>
        s.courses[0].segmentBests.push({ uuid: UUID_A, segment: 0, ms: 9999 }),
    ],
    [
      'segment bests while checkpoint order is not enforced',
      (s) => (s.courses[0].orderedCheckpoints = false),
    ],
    [
      'segment best with unknown key',
      (s) => (s.courses[0].segmentBests[0].name = 'Notch'),
    ],
  ]
  for (const [label, mutate] of cases) {
    const request =
      typeof mutate === 'object'
        ? signedRequest(null, { text: mutate.text })
        : (() => {
            const payload = structuredClone(
              snapshot([rankedCourse()], GENERATED + 1),
            )
            mutate(payload)
            return signedRequest(payload)
          })()
    const response = await send(env, request)
    assert.equal(response.status, 400, label)
    assert.deepEqual(
      await readJson(response),
      {
        ok: false,
        error: 'invalid_payload',
      },
      label,
    )
  }
  assert.equal(
    (await readJson(await getCourses(env))).courses[0].entrants,
    3,
    'rejected payloads changed nothing',
  )
})

test('a deleted course carries only its id and the flag', async () => {
  const env = environment(database())
  await post(env, snapshot([rankedCourse()]))
  const withFields = await post(
    env,
    snapshot([{ id: 'spring-circuit', deleted: true, laps: 3 }], GENERATED + 1),
  )
  assert.equal(withFields.status, 400)
  assert.deepEqual(await readJson(withFields), {
    ok: false,
    error: 'invalid_payload',
  })
  const idOnly = await post(
    env,
    snapshot([{ id: 'spring-circuit', deleted: true }], GENERATED + 1),
  )
  assert.equal(idOnly.status, 200)
  assert.deepEqual((await readJson(idOnly)).applied, ['spring-circuit'])
})

test('body limit is enforced on Content-Length and on the real stream', async () => {
  const env = environment(database())
  assert.equal(TIME_ATTACK_MAX_BODY_BYTES, 512 * 1024)
  const payload = snapshot([course()], GENERATED + 5)
  const base = JSON.stringify(payload)

  const exact = base + ' '.repeat(TIME_ATTACK_MAX_BODY_BYTES - base.length)
  const accepted = await send(
    env,
    signedRequest(null, { body: encoder.encode(exact) }),
  )
  assert.equal(accepted.status, 200, 'exactly 512 KiB is accepted')

  const oversize =
    base + ' '.repeat(TIME_ATTACK_MAX_BODY_BYTES + 1 - base.length)
  const declared = await send(
    env,
    signedRequest(null, {
      body: encoder.encode(oversize),
      headers: { 'content-length': String(oversize.length) },
    }),
  )
  assert.equal(declared.status, 413)
  assert.deepEqual(await readJson(declared), {
    ok: false,
    error: 'payload_too_large',
  })

  const chunk = new Uint8Array(300 * 1024)
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(chunk)
      controller.enqueue(chunk)
      controller.close()
    },
  })
  const chunked = await send(
    env,
    signedRequest(null, { stream, timestamp: nowSeconds() }),
  )
  assert.equal(chunked.status, 413, 'chunked body without Content-Length')
})

test('disabled or unconfigured endpoints answer 503 and wrong methods answer 405', async () => {
  const db = database()
  const disabled = environment(db, { TIME_ATTACK_ENABLED: 'false' })
  const unconfigured = environment(db, {
    TIME_ATTACK_WEBHOOK_SECRET: undefined,
  })
  const payload = snapshot([course()])

  for (const env of [disabled, unconfigured]) {
    const response = await post(env, payload)
    assert.equal(response.status, 503)
    assert.deepEqual(await readJson(response), { ok: false, error: 'disabled' })
  }
  const courses = await getCourses(disabled)
  assert.equal(courses.status, 503)
  assert.equal(courses.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await readJson(courses), { error: 'disabled' })
  assert.equal((await getCourse(disabled, 'spring-circuit')).status, 503)
  assert.equal(
    (
      await headHandler({
        request: new Request(`${ORIGIN}/api/time-attack/head/${SKIN_A}.png`),
        env: disabled,
        params: { file: `${SKIN_A}.png` },
        waitUntil: () => {},
      })
    ).status,
    503,
  )

  const getWebhook = await webhookHandler({
    request: new Request(`${ORIGIN}/api/time-attack/webhook`),
    env: disabled,
  })
  assert.equal(getWebhook.status, 405)
  assert.equal(getWebhook.headers.get('allow'), 'POST')
  const postCourses = await courseListHandler({
    request: new Request(`${ORIGIN}/api/time-attack/courses`, {
      method: 'POST',
    }),
    env: disabled,
  })
  assert.equal(postCourses.status, 405)
  assert.equal(postCourses.headers.get('allow'), 'GET')
  const postCourse = await courseHandler({
    request: new Request(`${ORIGIN}/api/time-attack/course?id=x`, {
      method: 'POST',
    }),
    env: disabled,
  })
  assert.equal(postCourse.headers.get('allow'), 'GET')
})

test('course ids are validated, and unknown or deleted courses answer 404', async () => {
  const env = environment(database())
  await post(env, snapshot([rankedCourse()]))
  assert.equal((await getCourse(env, 'no-such-course')).status, 404)
  assert.equal((await getCourse(env, 'spring-circuit')).status, 200)
  for (const url of [
    `${ORIGIN}/api/time-attack/course`,
    `${ORIGIN}/api/time-attack/course?id=${encodeURIComponent('a b')}`,
  ]) {
    const response = await courseHandler({ request: new Request(url), env })
    assert.equal(response.status, 400, url)
    assert.deepEqual(await readJson(response), { error: 'invalid_request' })
  }
})

test('replaying a snapshot is idempotent and large snapshots are chunked', async () => {
  const db = database()
  const env = environment(db)
  const records = Array.from({ length: 450 }, (_, i) =>
    record(uuidOf(i), `P${i}`, 1000 + i, { recordedAt: GENERATED - i }),
  )
  const segmentBests = Array.from({ length: 450 }, (_, i) => ({
    uuid: uuidOf(i),
    segment: 0,
    ms: 2000 + i,
  }))
  const payload = snapshot([
    course({ id: 'big', checkpoints: 0, records, segmentBests }),
  ])
  assert.equal((await post(env, payload)).status, 200)
  const first = await readJson(await getCourse(env, 'big'))
  assert.equal(first.ranking.length, 450)
  assert.equal(first.ranking[0].uuid, uuidOf(0))
  assert.equal(first.segmentRecords[0].uuid, uuidOf(0))
  assert.equal(Object.keys(first.playerSegments).length, 450)
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM time_attack_records').get().n,
    450,
  )

  const replay = await readJson(await post(env, payload))
  assert.deepEqual(replay.skipped, ['big'])
  const retry = await readJson(
    await post(
      env,
      snapshot(
        [course({ id: 'big', checkpoints: 0, records, segmentBests })],
        GENERATED + 1,
      ),
    ),
  )
  assert.deepEqual(retry.applied, ['big'])
  const second = await readJson(await getCourse(env, 'big'))
  const { updatedAt: _a, ...firstCourse } = first.course
  const { updatedAt: _b, ...secondCourse } = second.course
  assert.deepEqual(secondCourse, firstCourse)
  assert.deepEqual(second.ranking, first.ranking)
  assert.deepEqual(second.segmentRecords, first.segmentRecords)
  assert.deepEqual(second.playerSegments, first.playerSegments)
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM time_attack_records').get().n,
    450,
  )
})

test('a failed batch rolls back the course row and keeps the previous snapshot', async () => {
  const db = database()
  const env = environment(db)
  await post(env, snapshot([rankedCourse()]))
  db.exec('DROP TABLE time_attack_segment_bests')
  const response = await post(env, snapshot([course()], GENERATED + 1))
  assert.equal(response.status, 503)
  assert.deepEqual(await readJson(response), {
    ok: false,
    error: 'unavailable',
  })
  assert.equal(
    db
      .prepare('SELECT generated_at FROM time_attack_courses WHERE id = ?')
      .get('spring-circuit').generated_at,
    GENERATED,
  )
  // The previous snapshot has four rows, including the 2-lap record.
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM time_attack_records').get().n,
    4,
  )
})

test('head renders the 8x8 face with the hat composited on top', () => {
  const output = decode(renderHeadPng(skinPng()))
  assert.equal(output.width, 8)
  assert.equal(output.height, 8)
  assert.equal(output.channels, 4)
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      assert.deepEqual(
        pixel(output, x, y),
        (x + y) % 2 === 0 ? [0, 255, 0, 255] : [200, 100, 50, 255],
        `pixel ${x},${y}`,
      )
})

test('head accepts the legacy 64x32 layout and rejects other sizes', () => {
  const output = decode(renderHeadPng(skinPng(64, 32)))
  assert.equal(output.width, 8)
  assert.deepEqual(pixel(output, 1, 0), [200, 100, 50, 255])
  assert.throws(() => renderHeadPng(skinPng(32, 32)))
  assert.throws(() => renderHeadPng(skinPng(64, 48)))
  assert.throws(() => renderHeadPng(new Uint8Array([1, 2, 3])))
})

test('head alpha-composites a semi-transparent hat pixel over the face', () => {
  const paint = (x, y) => {
    if (x === 8 && y === 8) return [0, 0, 0, 255]
    if (x === 40 && y === 8) return [255, 255, 255, 128]
    return [0, 0, 0, 0]
  }
  const output = decode(renderHeadPng(skinPng(64, 64, paint)))
  assert.deepEqual(pixel(output, 0, 0), [128, 128, 128, 255])
})

test('head endpoint rejects malformed file names without fetching', async () => {
  await withMockedFetch(
    () => new Response(skinPng()),
    async (calls) => {
      for (const file of [
        'abc.png',
        `${'a'.repeat(31)}.png`,
        `${'a'.repeat(65)}.png`,
        `${SKIN_A.toUpperCase()}.png`,
        `${SKIN_A}.jpg`,
        SKIN_A,
      ]) {
        const response = await headRequest(file)
        assert.equal(response.status, 404, file)
        assert.equal(response.headers.get('cache-control'), 'no-store')
      }
      assert.equal(calls.length, 0)
    },
  )
})

test('head endpoint serves the rendered PNG and fails closed to 404 upstream', async () => {
  const file = `${SKIN_A}.png`
  await withMockedFetch(
    () => new Response(skinPng(), { status: 200 }),
    async (calls) => {
      const response = await headRequest(file)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-type'), 'image/png')
      assert.equal(
        response.headers.get('cache-control'),
        'public, max-age=31536000, immutable',
      )
      const output = decode(new Uint8Array(await response.arrayBuffer()))
      assert.equal(output.width, 8)
      assert.equal(
        calls[0].url,
        `https://textures.minecraft.net/texture/${SKIN_A}`,
      )
      assert.equal(calls[0].init.redirect, 'manual')
      assert.ok(calls[0].init.signal)
    },
  )

  const failures = [
    [
      'redirect',
      () =>
        new Response(null, {
          status: 302,
          headers: { location: 'https://example.invalid/' },
        }),
    ],
    ['not found', () => new Response('missing', { status: 404 })],
    ['network error', () => Promise.reject(new TypeError('network down'))],
    [
      'oversize body',
      () => new Response(new Uint8Array(256 * 1024 + 1), { status: 200 }),
    ],
    ['not a png', () => new Response('not png', { status: 200 })],
    ['32x32 skin', () => new Response(skinPng(32, 32), { status: 200 })],
  ]
  for (const [label, mock] of failures) {
    await withMockedFetch(mock, async () => {
      const response = await headRequest(file)
      assert.equal(response.status, 404, label)
      assert.equal(response.headers.get('cache-control'), 'no-store', label)
    })
  }
})

test('head endpoint caches successful renders and does not cache failures', async () => {
  const file = `${SKIN_A}.png`
  const original = globalThis.caches
  globalThis.caches = fakeCaches()
  try {
    await withMockedFetch(
      () => new Response(skinPng(), { status: 200 }),
      async (calls) => {
        const waited = []
        const context = (name) => ({
          request: new Request(`${ORIGIN}/api/time-attack/head/${name}`),
          env: environment(database()),
          params: { file: name },
          waitUntil: (promise) => waited.push(promise),
        })
        const first = await headHandler(context(file))
        assert.equal(first.status, 200)
        await Promise.all(waited)
        const second = await headHandler(context(file))
        assert.equal(second.status, 200)
        assert.equal(calls.length, 1, 'second request is served from the cache')
      },
    )
    await withMockedFetch(
      () => new Response('missing', { status: 404 }),
      async (calls) => {
        const other = 'b'.repeat(32)
        const first = await headRequest(`${other}.png`)
        const second = await headRequest(`${other}.png`)
        assert.equal(first.status, 404)
        assert.equal(second.status, 404)
        assert.equal(calls.length, 2, 'failures are not cached')
      },
    )
  } finally {
    globalThis.caches = original
  }
})

test('fetchSkinPng only accepts a 32 to 64 character lower-case hex hash', async () => {
  await withMockedFetch(
    () => new Response(skinPng(), { status: 200 }),
    async (calls) => {
      await assert.rejects(fetchSkinPng('ABCDEF'), /hash/)
      await assert.rejects(fetchSkinPng('../../etc'), /hash/)
      assert.equal(calls.length, 0)
      const bytes = await fetchSkinPng(SKIN_A)
      assert.equal(decode(bytes).width, 64)
    },
  )
})

function wrEntry(uuid, name, totalMs, achievedAt, laps = 3) {
  return { uuid, name, laps, totalMs, achievedAt }
}

// Records cover laps 3, a 1-lap record for Steve (skin source), and a newer 2-lap record for Notch.
function wrCourse(wrHistory) {
  return course({
    id: 'wr-course',
    records: [
      record(UUID_A, 'Notch', 90000, {
        recordedAt: 1765789000000,
        skin: SKIN_A,
      }),
      record(UUID_B, 'Alex', 95000, { recordedAt: 1765788000000 }),
      record(UUID_C, 'Steve', 30000, {
        laps: 1,
        recordedAt: 1765790000000,
        skin: SKIN_C,
      }),
      record(UUID_A, 'Notch', 40000, {
        laps: 2,
        recordedAt: 1765791000000,
        skin: SKIN_A_LATEST,
      }),
    ],
    segmentBests: [],
    wrHistory,
  })
}

// Sorted by achievedAt. Two laps-3 rows share 1765760000000 and are ordered by totalMs.
function wrHistoryFixture() {
  return [
    wrEntry(UUID_B, 'Alex', 100000, 1765700000000),
    wrEntry(UUID_A, 'Notch', 95000, 1765720000000),
    wrEntry(UUID_C, 'Steve', 92000, 1765740000000),
    wrEntry(UUID_C, 'Steve', 30000, 1765745000000, 1),
    wrEntry(UUID_A, 'Notch', 90000, 1765760000000),
    wrEntry(UUID_B, 'Alex', 91000, 1765760000000),
    wrEntry(UUID_D, 'Ghost', 99000, 1765770000000),
  ]
}

const wrRowCount = (db) =>
  db.prepare('SELECT count(*) AS n FROM time_attack_wr_history').get().n

test('wrHistory is stored for every lap count and fully replaced by each snapshot', async () => {
  const db = database()
  const env = environment(db)
  assert.equal(
    (await post(env, snapshot([wrCourse(wrHistoryFixture())], GENERATED)))
      .status,
    200,
  )
  assert.equal(wrRowCount(db), 7, 'six laps-3 rows and one laps-1 row')
  assert.equal(
    (await readJson(await getCourse(env, 'wr-course'))).wrHistory.length,
    6,
  )

  const replaced = await readJson(
    await post(
      env,
      snapshot(
        [wrCourse([wrEntry(UUID_C, 'Steve', 88000, 1765800000000)])],
        GENERATED + 1,
      ),
    ),
  )
  assert.deepEqual(replaced.applied, ['wr-course'])
  assert.equal(wrRowCount(db), 1)

  // An omitted wrHistory means an empty list, so the stored history is cleared.
  await post(env, snapshot([wrCourse(undefined)], GENERATED + 2))
  assert.equal(wrRowCount(db), 0)

  await post(
    env,
    snapshot([wrCourse(wrHistoryFixture().slice(0, 2))], GENERATED + 3),
  )
  assert.equal(wrRowCount(db), 2)

  // A tombstone removes the history, and a stale resend cannot bring it back.
  const tombstone = await readJson(
    await post(
      env,
      snapshot([{ id: 'wr-course', deleted: true }], GENERATED + 4),
    ),
  )
  assert.deepEqual(tombstone.applied, ['wr-course'])
  assert.equal(wrRowCount(db), 0)
  const stale = await readJson(
    await post(env, snapshot([wrCourse(wrHistoryFixture())], GENERATED + 3)),
  )
  assert.deepEqual(stale.skipped, ['wr-course'])
  assert.equal(wrRowCount(db), 0)
})

test('wrHistory rejects a descending order, duplicate keys, bad values and more than 1000 entries', async () => {
  const env = environment(database())
  assert.equal(
    (await post(env, snapshot([wrCourse(wrHistoryFixture())], GENERATED)))
      .status,
    200,
  )
  const bulk = (count) =>
    Array.from({ length: count }, (_, i) =>
      wrEntry(uuidOf(i), `P${i}`, 1000 + i, i),
    )
  const cases = [
    [
      'descending achievedAt',
      [wrEntry(UUID_A, 'Notch', 90000, 20), wrEntry(UUID_B, 'Alex', 91000, 10)],
    ],
    [
      'duplicate (laps, achievedAt, uuid)',
      [wrEntry(UUID_A, 'Notch', 90000, 5), wrEntry(UUID_A, 'Notch', 89000, 5)],
    ],
    ['1001 entries', bulk(1001)],
    ['name of 17 characters', [wrEntry(UUID_A, 'a'.repeat(17), 90000, 1)]],
    ['empty name', [wrEntry(UUID_A, '', 90000, 1)]],
    ['laps 0', [wrEntry(UUID_A, 'Notch', 90000, 1, 0)]],
    ['totalMs over one day', [wrEntry(UUID_A, 'Notch', 86_400_001, 1)]],
    ['negative achievedAt', [wrEntry(UUID_A, 'Notch', 90000, -1)]],
    ['upper-case uuid', [wrEntry(UUID_A.toUpperCase(), 'Notch', 90000, 1)]],
    ['unknown key', [{ ...wrEntry(UUID_A, 'Notch', 90000, 1), rank: 1 }]],
    ['null list', null],
  ]
  for (const [label, entries] of cases) {
    const response = await post(
      env,
      snapshot([wrCourse(entries)], GENERATED + 1),
    )
    assert.equal(response.status, 400, label)
    assert.deepEqual(
      await readJson(response),
      { ok: false, error: 'invalid_payload' },
      label,
    )
  }
  assert.equal(
    (await readJson(await getCourse(env, 'wr-course'))).wrHistory.length,
    6,
    'rejected payloads change nothing',
  )

  // The limit is inclusive, so exactly 1000 entries are accepted.
  const full = await post(env, snapshot([wrCourse(bulk(1000))], GENERATED + 2))
  assert.equal(full.status, 200)
  assert.equal(
    (await readJson(await getCourse(env, 'wr-course'))).wrHistory.length,
    1000,
  )
})

test('course API adds diffMs, keeps the current laps only, and takes skin from the latest record', async () => {
  const env = environment(database())
  await post(env, snapshot([wrCourse(wrHistoryFixture())], GENERATED))
  const detail = await readJson(await getCourse(env, 'wr-course'))
  assert.deepEqual(detail.wrHistory, [
    {
      achievedAt: 1765700000000,
      totalMs: 100000,
      uuid: UUID_B,
      name: 'Alex',
      skin: null,
      diffMs: null,
    },
    {
      achievedAt: 1765720000000,
      totalMs: 95000,
      uuid: UUID_A,
      name: 'Notch',
      skin: SKIN_A_LATEST,
      diffMs: -5000,
    },
    {
      achievedAt: 1765740000000,
      totalMs: 92000,
      uuid: UUID_C,
      name: 'Steve',
      skin: SKIN_C,
      diffMs: -3000,
    },
    {
      achievedAt: 1765760000000,
      totalMs: 90000,
      uuid: UUID_A,
      name: 'Notch',
      skin: SKIN_A_LATEST,
      diffMs: -2000,
    },
    {
      achievedAt: 1765760000000,
      totalMs: 91000,
      uuid: UUID_B,
      name: 'Alex',
      skin: null,
      diffMs: 1000,
    },
    {
      achievedAt: 1765770000000,
      totalMs: 99000,
      uuid: UUID_D,
      name: 'Ghost',
      skin: null,
      diffMs: 8000,
    },
  ])
  // The 1-lap row is excluded, so it cannot affect the diff of the row after it.
  assert.equal(
    detail.wrHistory.some((entry) => entry.totalMs === 30000),
    false,
  )
})

test('home race record catalog keeps only well-formed entries', () => {
  assert.deepEqual(parseRaceRecordCatalog(undefined), [])
  assert.deepEqual(parseRaceRecordCatalog('not json'), [])
  assert.deepEqual(parseRaceRecordCatalog('{"id":"kuwa_race_track"}'), [])
  assert.deepEqual(
    parseRaceRecordCatalog(
      JSON.stringify([
        { id: 'kuwa_race_track', name: 'くわサーキット' },
        { id: 3, name: 'not a string id' },
        null,
        { id: 'teikoku_race_track' },
      ]),
    ),
    [{ id: 'kuwa_race_track', name: 'くわサーキット' }],
  )
})

test('home race record keeps registered courses that have at least one record', () => {
  const catalog = [
    { id: 'Lumisia_athletic', name: 'Lumisiaアスレチック' },
    { id: 'kkr_race_track', name: 'ココラヘンノサーキット' },
    { id: 'kuwa_race_track', name: 'くわサーキット' },
  ]
  const record = {
    uuid: UUID_A,
    name: 'Notch',
    totalMs: 90000,
    recordedAt: 1765760000000,
    skin: null,
  }
  const summaries = [
    { id: 'Lumisia_athletic', top: null },
    { id: 'kkr_race_track', top: record },
    { id: 'unregistered_course', top: record },
    { id: 'kuwa_race_track', top: null },
  ]
  assert.deepEqual(selectRaceRecordCourses(catalog, summaries), [catalog[1]])
  assert.deepEqual(selectRaceRecordCourses(catalog, []), [])
})

test('home race record random pick covers every candidate and is empty without one', () => {
  assert.equal(RACE_RECORD_ROWS, 5)
  assert.equal(pickRandomCourse([]), undefined)
  assert.equal(
    pickRandomCourse(['a', 'b', 'c'], () => 0),
    'a',
  )
  assert.equal(
    pickRandomCourse(['a', 'b', 'c'], () => 0.5),
    'b',
  )
  assert.equal(
    pickRandomCourse(['a', 'b', 'c'], () => 0.999999),
    'c',
  )
})
