import test from 'node:test'
import modelConfig from '../config/ai-models.cjs'
import skinBridge from '../cloudflare/skin-openai/worker.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { encode, decode } from 'fast-png'
import {
  PARTS,
  FACES,
  LAYERS,
  regions,
  applyDesign,
  decodePixels,
  encodePixels,
  requestSchema,
  validateSkin,
} from '../src/lib/skin-maker.ts'
import { readSkinPng, skinPngUrl } from '../src/lib/skin-png.ts'
import {
  onRequest,
  modelInput,
  parseCompletion,
  readBody,
  RESERVE_SQL,
  MAX_TOKENS,
  REFUND_SQL,
} from '../functions/api/skin-maker.ts'
import { getSkinMakerUi } from '../src/data/skin-maker-ui.ts'
import { LOCALES } from '../src/i18n/config.ts'
import {
  EXAMPLE_SKIN_URL,
  PROMPT_LIMIT,
  insertPromptExample,
} from '../src/lib/skin-prompt.ts'
import {
  isMostlyVisible,
  isNear,
  isStacked,
  revealDelta,
} from '../src/lib/skin-scroll.ts'

const WORKERS_MODEL = '@cf/example/chat-model'

const create = (model = 'classic') => ({
  mode: 'create',
  model,
  prompt: 'Original green explorer',
  token: 'token',
  consent: true,
})
const design = (model = 'classic') => ({
  palette: { 1: '#cc9966', 2: '#223344' },
  faces: Object.fromEntries(
    regions(model)
      .filter((r) => r.layer === 'base')
      .map((r) => [
        `${r.part}.${r.layer}.${r.face}`,
        Array(r.h).fill((r.face === 'back' ? '2' : '1').repeat(r.w)),
      ]),
  ),
})
const skin = (model = 'classic') =>
  applyDesign(design(model), create(model)).pixels
for (const model of ['classic', 'slim'])
  test(`${model}: atlas coverage, bounds, no overlapping parts/layers, PNG roundtrip`, () => {
    const atlas = regions(model),
      used = new Set()
    assert.equal(atlas.length, 72)
    for (const r of atlas)
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) {
          assert.ok(x >= 0 && x < 64 && y >= 0 && y < 64)
          assert.ok(!used.has(y * 64 + x), JSON.stringify(r))
          used.add(y * 64 + x)
        }
    assert.equal(used.size, model === 'classic' ? 3264 : 3136)
    const pixels = skin(model)
    const png = Buffer.from(skinPngUrl(pixels).split(',')[1], 'base64')
    assert.deepEqual(readSkinPng(png, model), pixels)
    const image = decode(png)
    assert.equal(image.width, 64)
    assert.equal(image.height, 64)
    assert.equal(image.channels, 4)
    for (let i = 0; i < 4096; i++)
      if (!used.has(i)) assert.equal(pixels[i * 4 + 3], 0)
  })
test('known UV fixtures include asymmetric limbs and Slim padding', () => {
  const get = (model, part, layer, face) =>
    regions(model).find(
      (r) => r.part === part && r.layer === layer && r.face === face,
    )
  assert.deepEqual(get('classic', 'head', 'base', 'front'), {
    part: 'head',
    layer: 'base',
    face: 'front',
    x: 8,
    y: 8,
    w: 8,
    h: 8,
  })
  assert.deepEqual(get('slim', 'leftArm', 'outer', 'back'), {
    part: 'leftArm',
    layer: 'outer',
    face: 'back',
    x: 59,
    y: 52,
    w: 3,
    h: 12,
  })
  assert.deepEqual(get('classic', 'leftLeg', 'base', 'front'), {
    part: 'leftLeg',
    layer: 'base',
    face: 'front',
    x: 20,
    y: 52,
    w: 4,
    h: 12,
  })
  assert.deepEqual(get('slim', 'rightArm', 'base', 'bottom'), {
    part: 'rightArm',
    layer: 'base',
    face: 'bottom',
    x: 47,
    y: 16,
    w: 3,
    h: 4,
  })
})

test('live synthetic reference face grids render deterministically into valid Slim UVs', () => {
  const source = JSON.parse(
    readFileSync(
      new URL('./fixtures/skin-maker/reference-design.json', import.meta.url),
      'utf8',
    ),
  )
  const expected = readSkinPng(
    readFileSync(
      new URL('./fixtures/skin-maker/reference-slim.png', import.meta.url),
    ),
    'slim',
  )
  assert.deepEqual(applyDesign(source, create('slim')).pixels, expected)
  assert.equal(source.faces['head.base.right'].length, 12)
  assert.equal(
    regions('slim').find((r) => r.part === 'head' && r.face === 'right').h,
    8,
  )
  const malformed = structuredClone(source)
  malformed.faces['head.base.right'][0] = '1'
  assert.throws(() => applyDesign(malformed, create('slim')))
  const invalid = structuredClone(source)
  invalid.faces['head.base.right'][0] = 'zzzzzzzz'
  assert.throws(() => applyDesign(invalid, create('slim')))
})
test('palette PNG skin imports correctly', () => {
  const image = encode({
    width: 64,
    height: 64,
    depth: 8,
    channels: 1,
    data: new Uint8Array(4096),
    palette: [[27, 31, 43, 255]],
  })
  assert.deepEqual(
    readSkinPng(image, 'classic').slice(0, 4),
    new Uint8Array([27, 31, 43, 255]),
  )
})

test('packed 4-bit palette is unpacked without swapping adjacent pixels', () => {
  const image = encode({
    width: 64,
    height: 64,
    depth: 4,
    channels: 1,
    data: new Uint8Array(2048).fill(0x10),
    palette: [
      [12, 13, 14, 255],
      [91, 92, 93, 255],
    ],
  })
  assert.deepEqual(
    Array.from(readSkinPng(image, 'classic').slice(0, 8)),
    [91, 92, 93, 255, 12, 13, 14, 255],
  )
})
test('input schema is bounded and requires consent; RGBA length exact', () => {
  assert.ok(requestSchema.safeParse(create()).success)
  for (const value of [
    { ...create(), consent: false },
    { ...create(), mode: 'edit' },
    { ...create(), prompt: 'x'.repeat(1201) },
    { ...create(), model: 'unknown' },
    { ...create(), reference: { width: 257, height: 1, pixels: 'AAAA' } },
    { ...create(), url: 'https://bad.invalid' },
  ])
    assert.equal(requestSchema.safeParse(value).success, false)
  assert.throws(() => decodePixels('AAAA', 64, 64))
  assert.deepEqual(decodePixels(encodePixels(skin()), 64, 64), skin())
})
test('streamed request bound works without Content-Length', async () => {
  const request = new Request('https://test.invalid', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: new ReadableStream({
      start(c) {
        c.enqueue(new Uint8Array(450001))
        c.close()
      },
    }),
    duplex: 'half',
  })
  await assert.rejects(readBody(request))
})

function database() {
  const db = new DatabaseSync(':memory:')
  db.exec(
    readFileSync(
      new URL('../migrations/skin-maker/0001_usage.sql', import.meta.url),
      'utf8',
    ),
  )
  db.exec(
    readFileSync(
      new URL('../migrations/skin-maker/0002_diagnostics.sql', import.meta.url),
      'utf8',
    ),
  )
  return db
}
test('SQL atomically caps per-minute, daily client and global reservations', () => {
  const db = database(),
    statement = db.prepare(RESERVE_SQL)
  let id = 0
  const reserve = (client, time = 1000, day = '2026-09-07') =>
    statement.get(
      String(++id),
      day,
      client,
      time,
      day,
      day,
      client,
      client,
      time - 60,
    )
  assert.ok(reserve('a'))
  assert.equal(reserve('a'), undefined)
  for (let i = 1; i < 5; i++) assert.ok(reserve('a', 1000 + i * 60))
  assert.equal(reserve('a', 1500), undefined)
  for (let i = 0; i < 95; i++) assert.ok(reserve('b' + i))
  assert.equal(reserve('last'), undefined)
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM skin_maker_usage').get().n,
    100,
  )
  assert.ok(reserve('next', 90000, '2026-09-08'))
  db.close()
})

test('中央の設計モデルがPortalとブリッジを通り、明示モデルと拒否条件を保つ', async (t) => {
  const stored = modelConfig.features['skin.design']
  const original = { ...stored }
  t.after(() => Object.assign(stored, original))
  const db = database()
  t.after(() => db.close())

  stored.api_model_id = 'fixture-meta-design-v2'
  const upstreamModels = []
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({
        success: true,
        hostname: 'asv.acecore.net',
        action: 'skin-maker',
      })
    }
    assert.equal(url, 'https://api.meta.ai/v1/chat/completions')
    const body = JSON.parse(request.body)
    upstreamModels.push(body.model)
    assert.equal(body.reasoning_effort, 'medium')
    assert.equal(body.max_completion_tokens, 24000)
    assert.equal(body.store, false)
    assert.equal(body.stream, false)
    return Response.json({
      choices: [
        {
          finish_reason: 'stop',
          message: { content: JSON.stringify(design()) },
        },
      ],
    })
  })

  const bridgeEnv = { META_API_KEY_STORE: { get: async () => 'synthetic' } }
  const service = {
    fetch: (url, request) =>
      skinBridge.fetch(new Request(url, request), bridgeEnv),
  }
  const env = {
    SKIN_MAKER_ENABLED: 'true',
    SKIN_TURNSTILE_SECRET: 'synthetic',
    SKIN_QUOTA_SALT: 'synthetic-salt',
    SKIN_TURNSTILE_SITE_KEY: 'fixture',
    SKIN_OPENAI_SERVICE: service,
    SEARCH_RATE_LIMIT_DB: {
      prepare(sql) {
        return {
          bind(...args) {
            return {
              first: async () => db.prepare(sql).get(...args),
              run: async () => db.prepare(sql).run(...args),
            }
          },
        }
      },
    },
  }
  const request = (method, override = {}, ip = '192.0.2.1') =>
    onRequest({
      env: { ...env, ...override },
      request: new Request('https://asv.acecore.net/api/skin-maker', {
        method,
        headers: {
          origin: 'https://asv.acecore.net',
          'content-type': 'application/json',
          'cf-connecting-ip': ip,
        },
        ...(method === 'POST' ? { body: JSON.stringify(create()) } : {}),
      }),
    })

  const status = await request('GET')
  assert.equal((await status.json()).enabled, true)
  assert.equal((await request('POST')).status, 200)
  assert.equal(
    (await request('POST', { SKIN_AI_MODEL: 'muse-ember-1.0' }, '192.0.2.2'))
      .status,
    200,
  )
  assert.deepEqual(upstreamModels, [
    'fixture-meta-design-v2',
    'fixture-meta-design-v2',
  ])

  const legacy = await service.fetch('https://skin-openai.internal/v1/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'muse-ember-1.0', ...modelInput(create()) }),
  })
  assert.equal(legacy.status, 200)
  assert.deepEqual(upstreamModels, Array(3).fill('fixture-meta-design-v2'))
  const invalid = await service.fetch('https://skin-openai.internal/v1/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: 'fixture-unapproved-model',
      ...modelInput(create()),
    }),
  })
  assert.equal(invalid.status, 400)

  stored.provider = 'openai'
  const unavailable = await request('GET')
  assert.equal((await unavailable.json()).enabled, false)
  const pinned = await request('GET', { SKIN_AI_MODEL: 'muse-ember-1.0' })
  assert.equal((await pinned.json()).enabled, false)
  assert.deepEqual(upstreamModels, Array(3).fill('fixture-meta-design-v2'))
})

test('API fails closed, verifies hostname/action and does not spend on invalid or over-quota requests', async () => {
  const db = database()
  const aiCalls = []
  let calls = 0,
    verification = {
      success: true,
      hostname: 'asv.acecore.net',
      action: 'skin-maker',
    }
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => Response.json(verification)
  const env = {
    SKIN_MAKER_ENABLED: 'true',
    SKIN_AI_MODEL: WORKERS_MODEL,
    SKIN_TURNSTILE_SECRET: 'synthetic',
    SKIN_QUOTA_SALT: 'synthetic-salt',
    SKIN_TURNSTILE_SITE_KEY: 'test',
    AI: {
      run: async (model, input, options) => {
        aiCalls.push({ model, input, options })
        calls++
        return {
          choices: [
            {
              finish_reason: 'stop',
              message: { content: JSON.stringify(design()) },
            },
          ],
        }
      },
    },
    SEARCH_RATE_LIMIT_DB: {
      prepare(sql) {
        return {
          bind(...args) {
            return {
              first: async () => db.prepare(sql).get(...args),
              run: async () => db.prepare(sql).run(...args),
            }
          },
        }
      },
    },
  }
  const send = (input = create(), overrides = {}, headers = {}) =>
    onRequest({
      env: { ...env, ...overrides },
      request: new Request('https://asv.acecore.net/api/skin-maker', {
        method: 'POST',
        headers: {
          origin: 'https://asv.acecore.net',
          'content-type': 'application/json',
          'cf-connecting-ip': '192.0.2.1',
          ...headers,
        },
        body: JSON.stringify(input),
      }),
    })
  try {
    assert.equal(
      (await send(create(), { SKIN_MAKER_ENABLED: 'false' })).status,
      503,
    )
    assert.equal(
      (await send(create(), { SKIN_QUOTA_SALT: undefined })).status,
      503,
    )
    assert.equal(
      (await send(create(), {}, { origin: 'https://elsewhere.invalid' }))
        .status,
      403,
    )
    assert.equal((await send({ ...create(), consent: false })).status, 400)
    assert.equal(
      (await send({ ...create(), mode: 'edit', current: encodePixels(skin()) }))
        .status,
      400,
    )
    verification = { ...verification, hostname: 'elsewhere.invalid' }
    assert.equal((await send()).status, 403)
    verification = {
      ...verification,
      hostname: 'asv.acecore.net',
      action: 'other',
    }
    assert.equal((await send()).status, 403)
    assert.equal(calls, 0)
    verification = { ...verification, action: 'skin-maker' }
    const response = await send()
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(aiCalls[0].model, WORKERS_MODEL)
    assert.equal(aiCalls[0].options.gateway, undefined)
    assert.deepEqual(
      decodePixels((await response.json()).pixels, 64, 64),
      skin(),
    )
    assert.equal((await send()).status, 429)
    assert.equal(calls, 1)
    const failed = await send(
      create(),
      {
        AI: {
          run: async () => {
            calls++
            throw new Error('upstream private detail')
          },
        },
      },
      { 'cf-connecting-ip': '192.0.2.2' },
    )
    assert.equal(failed.status, 502)
    const failedBody = await failed.json()
    assert.match(failedBody.requestId, /^[0-9a-f-]{36}$/)
    const saved = db
      .prepare('SELECT * FROM skin_maker_diagnostics WHERE id = ?')
      .get(failedBody.requestId)
    assert.equal(saved.stage, 'ai')
    assert.equal(saved.code, 'ai_failed')
    assert.equal(saved.status, 502)
    assert.equal(JSON.stringify(saved).includes('private'), false)
    assert.equal(JSON.stringify(failedBody).includes('private'), false)
    assert.equal(failedBody.refunded, true)
    const usage = () =>
      db
        .prepare(
          "SELECT client LIKE 'refund:%' AS refunded, count(*) AS n FROM skin_maker_usage GROUP BY 1 ORDER BY 1",
        )
        .all()
        .map((row) => [row.refunded, row.n])
    assert.deepEqual(usage(), [
      [0, 1],
      [1, 1],
    ])
    // The refund also releases the 60-second limit; success is never refunded.
    assert.equal(
      (await send(create(), {}, { 'cf-connecting-ip': '192.0.2.2' })).status,
      200,
    )
    assert.deepEqual(usage(), [
      [0, 2],
      [1, 1],
    ])
    const broken = {
      AI: {
        run: async () => ({ response: 'not json' }),
      },
    }
    const ip = { 'cf-connecting-ip': '192.0.2.3' }
    for (let i = 0; i < 3; i++)
      assert.equal(
        (await (await send(create(), broken, ip)).json()).refunded,
        true,
      )
    const fourth = await send(create(), broken, ip)
    assert.equal(fourth.status, 502)
    assert.equal((await fourth.json()).refunded, false)
    assert.equal((await send(create(), broken, ip)).status, 429)
    assert.deepEqual(usage(), [
      [0, 3],
      [1, 4],
    ])
    // A failing refund must not replace the original error.
    const failingRefund = {
      SEARCH_RATE_LIMIT_DB: {
        prepare(sql) {
          if (sql === REFUND_SQL) throw new Error('private refund detail')
          return env.SEARCH_RATE_LIMIT_DB.prepare(sql)
        },
      },
    }
    const unrefunded = await send(
      create(),
      { ...broken, ...failingRefund },
      { 'cf-connecting-ip': '192.0.2.4' },
    )
    assert.equal(unrefunded.status, 502)
    const unrefundedBody = await unrefunded.json()
    assert.equal(unrefundedBody.refunded, false)
    assert.equal(
      db
        .prepare('SELECT code FROM skin_maker_diagnostics WHERE id = ?')
        .get(unrefundedBody.requestId).code,
      'invalid_json',
    )
  } finally {
    globalThis.fetch = originalFetch
    db.close()
  }
})
test('all supported locales have complete nonempty controls', () => {
  for (const locale of LOCALES) {
    const c = getSkinMakerUi(locale)
    assert.match(c.consent, /Meta/)
    assert.match(c.consent, /Cloudflare Workers AI/)
    assert.match(c.privacy, /Meta/)
    assert.ok(
      Object.values(c).every((v) =>
        Array.isArray(v) ? v.every(Boolean) : !!v,
      ),
    )
    assert.equal(c.faceNames.length, 6)
    assert.equal(c.layerNames.length, 2)
  }
})

test('create requests reject incomplete edits and unrelated edit fields', () => {
  assert.equal(requestSchema.safeParse(create()).success, true)
  for (const extra of [
    { mode: 'edit' },
    { current: encodePixels(skin()) },
    { parts: ['head'] },
    { layers: ['base'] },
    { faces: ['front'] },
  ])
    assert.equal(
      requestSchema.safeParse({ ...create(), ...extra }).success,
      false,
    )
  assert.throws(() => applyDesign({ palette: {}, recolors: [] }, create()))
  assert.throws(() => applyDesign({ palette: {}, patches: [] }, create()))
})
test('completion parsing and reference input remain available', () => {
  assert.deepEqual(parseCompletion({ response: '```json\n{}\n```' }), {})
  assert.throws(() =>
    parseCompletion({
      choices: [{ finish_reason: 'length', message: { content: '{}' } }],
    }),
  )
  const input = modelInput({
    ...create(),
    reference: { width: 64, height: 64, pixels: encodePixels(skin()) },
  })
  assert.equal(input.max_completion_tokens, MAX_TOKENS)
  assert.equal(input.store, false)
  assert.equal(input.reasoning_effort, 'medium')
  assert.equal('temperature' in input, false)
  assert.ok(
    input.messages[0].content.some(
      (v) => v.type === 'image_url' && v.image_url.url === skinPngUrl(skin()),
    ),
  )
})

test('live text generation retains the exact validated atlas', () => {
  const fixture = (name) =>
    readFileSync(new URL(`./fixtures/skin-maker/${name}`, import.meta.url))
  assert.deepEqual(
    applyDesign(JSON.parse(fixture('text-design.json')), create()).pixels,
    readSkinPng(fixture('text-classic.png'), 'classic'),
  )
})

test('live refused:false completion is a valid skin without changing its pixels', () => {
  const fixture = (name) =>
    readFileSync(new URL(`./fixtures/skin-maker/${name}`, import.meta.url))
  const source = JSON.parse(fixture('non-refused-design.json'))
  assert.equal(source.refused, false)
  assert.deepEqual(
    applyDesign(source, create()).pixels,
    readSkinPng(fixture('non-refused-classic.png'), 'classic'),
  )
})

test('API distinguishes explicit refusal from false and still rejects malformed designs', async () => {
  const source = JSON.parse(
    readFileSync(
      new URL('./fixtures/skin-maker/non-refused-design.json', import.meta.url),
    ),
  )
  const expected = readSkinPng(
    readFileSync(
      new URL('./fixtures/skin-maker/non-refused-classic.png', import.meta.url),
    ),
    'classic',
  )
  const missingFace = structuredClone(source)
  delete missingFace.faces['head.base.front']
  const invalidSymbol = structuredClone(source)
  invalidSymbol.faces['head.base.front'][0] = 'zzzzzzzz'
  const cases = [
    [source, 200],
    [{ palette: source.palette, faces: source.faces }, 200],
    [{ refused: true }, 422],
    [{ ...source, refused: true }, 422],
    ...['false', 'true', 0, null].map((refused) => [
      { ...source, refused },
      502,
    ]),
    [missingFace, 502],
    [invalidSymbol, 502],
  ]
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () =>
    Response.json({
      success: true,
      hostname: 'asv.acecore.net',
      action: 'skin-maker',
    })
  try {
    for (const [completion, expectedStatus] of cases) {
      let calls = 0
      const response = await onRequest({
        env: {
          SKIN_MAKER_ENABLED: 'true',
          SKIN_AI_MODEL: WORKERS_MODEL,
          SKIN_TURNSTILE_SECRET: 'synthetic',
          SKIN_QUOTA_SALT: 'synthetic',
          SKIN_TURNSTILE_SITE_KEY: 'synthetic',
          SEARCH_RATE_LIMIT_DB: {
            prepare: () => ({
              bind: () => ({
                first: async () => ({ id: 'reserved' }),
                run: async () => ({}),
              }),
            }),
          },
          AI: {
            run: async () => {
              calls++
              return {
                choices: [
                  {
                    finish_reason: 'stop',
                    message: { content: JSON.stringify(completion) },
                  },
                ],
              }
            },
          },
        },
        request: new Request('https://asv.acecore.net/api/skin-maker', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: 'https://asv.acecore.net',
            'cf-connecting-ip': '192.0.2.45',
          },
          body: JSON.stringify(create()),
        }),
      })
      assert.equal(calls, 1, 'never retry a model request')
      assert.equal(
        response.status,
        expectedStatus,
        `refused=${completion.refused}`,
      )
      const body = await response.json()
      if (expectedStatus === 200)
        assert.deepEqual(decodePixels(body.pixels, 64, 64), expected)
      else
        assert.deepEqual(body, {
          error: expectedStatus === 422 ? 'refused' : 'generation_failed',
          requestId: body.requestId,
          ...(expectedStatus === 502 ? { refunded: true } : {}),
        })
    }
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('diagnostics persist safe classifications and retain the original result on storage failure', async (t) => {
  const { skinDiagnostics, failureCode } =
    await import('../functions/_lib/skin-diagnostics.ts')
  const logs = []
  t.mock.method(console, 'error', (v) => logs.push(v))
  t.mock.method(console, 'info', (v) => logs.push(v))
  const db = database()
  const adapter = {
    prepare: (sql) => ({
      bind: (...args) => ({ run: async () => db.prepare(sql).run(...args) }),
    }),
  }
  const d = skinDiagnostics(adapter, 'synthetic-id')
  await d.record('verification', 'verification', 403)
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM skin_maker_diagnostics').get().n,
    0,
  )
  db.prepare(
    'INSERT INTO skin_maker_diagnostics VALUES (?, ?, ?, ?, ?, ?)',
  ).run('expired', 0, 'ai', 'started', 0, 0)
  d.reserve()
  await d.record('ai', 'started', 0)
  assert.equal(
    db.prepare('SELECT code FROM skin_maker_diagnostics').get().code,
    'started',
  )
  const privateError = new Error('PRIVATE prompt image token ip provider body')
  const cases = [
    ['ai', privateError, 'ai_failed'],
    ['ai', new DOMException('PRIVATE', 'TimeoutError'), 'timeout'],
    ['completion', new SyntaxError('PRIVATE'), 'invalid_json'],
    ['completion', new Error('incomplete'), 'incomplete'],
    [
      'design',
      Object.assign(new Error('PRIVATE'), { name: 'ZodError' }),
      'schema_other',
    ],
    ...[
      ['palette', 'schema_palette'],
      ['faces', 'schema_faces'],
      ['refused', 'schema_other'],
    ].map(([field, code]) => [
      'design',
      Object.assign(new Error('PRIVATE'), {
        name: 'ZodError',
        issues: [{ path: [field, 'PRIVATE'], message: 'PRIVATE' }],
      }),
      code,
    ]),
    ...[
      'ai_rate_limited',
      'ai_upstream_4xx',
      'ai_upstream_5xx',
      'ai_bridge',
    ].map((code) => ['ai', new Error(code), code]),
    ['design', new Error('palette'), 'palette'],
    ['cleanup', privateError, 'cleanup_failed'],
  ]
  for (const [stage, error, expected] of cases) {
    assert.equal(failureCode(stage, error), expected)
    await d.record(stage, failureCode(stage, error), 502)
    const row = db.prepare('SELECT * FROM skin_maker_diagnostics').get()
    assert.equal(row.id, 'synthetic-id')
    assert.equal(row.stage, stage)
    assert.equal(row.code, expected)
    assert.ok(row.elapsed_ms >= 0)
    assert.equal(JSON.stringify(row).includes('PRIVATE'), false)
  }
  const broken = skinDiagnostics(
    {
      prepare() {
        throw privateError
      },
    },
    'broken-id',
  )
  broken.reserve()
  await broken.record('ai', 'ai_failed', 502)
  assert.ok(logs.some((v) => v.includes('persistence_failed')))
  assert.equal(logs.join('').includes('PRIVATE'), false)
  db.close()
})

test('refund SQL moves only the matching reservation and stops at three per UTC day', () => {
  const db = database()
  const insert = db.prepare('INSERT INTO skin_maker_usage VALUES (?, ?, ?, ?)')
  const refund = (id, client = 'a', day = '2026-09-07') =>
    db
      .prepare(REFUND_SQL)
      .get(`refund:${client}`, id, client, day, `refund:${client}`)
  for (let i = 0; i < 5; i++) insert.run(`a${i}`, '2026-09-07', 'a', i)
  insert.run('b', '2026-09-07', 'b', 0)
  insert.run('next', '2026-09-08', 'a', 0)
  assert.equal(refund('b'), undefined)
  for (let i = 0; i < 3; i++) assert.ok(refund(`a${i}`))
  assert.equal(refund('a0'), undefined)
  assert.equal(refund('a3'), undefined)
  assert.ok(refund('b', 'b'))
  assert.ok(refund('next', 'a', '2026-09-08'))
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM skin_maker_usage').get().n,
    7,
  )
  db.close()
})

test('minor grid damage is repaired for new skins only, within fixed limits', () => {
  const face = 'head.base.front'
  const atlas = regions('classic')
  const region = (layer) =>
    atlas.find(
      (r) => r.part === 'head' && r.layer === layer && r.face === 'front',
    )
  const pixel = (pixels, x, y, layer = 'base') => {
    const r = region(layer)
    const offset = ((r.y + y) * 64 + r.x + x) * 4
    return Array.from(pixels.slice(offset, offset + 4))
  }
  const skinColor = [0xcc, 0x99, 0x66, 255]
  const dark = [0x22, 0x33, 0x44, 255]
  const withRows = (rows, key = face) => {
    const value = design()
    value.faces[key] = rows
    return value
  }
  const plain = () => Array(8).fill('11111111')
  const render = (rows, key) =>
    applyDesign(withRows(rows, key), create()).pixels

  // Ragged rows within +-2 are sampled by their own width.
  const ragged = plain()
  ragged[0] = '111222'
  ragged[1] = '1111122222'
  const pixels = render(ragged)
  assert.deepEqual(pixel(pixels, 0, 0), skinColor)
  assert.deepEqual(pixel(pixels, 7, 0), dark)
  assert.deepEqual(pixel(pixels, 3, 1), skinColor)
  assert.deepEqual(pixel(pixels, 7, 1), dark)
  for (const row of ['11111', '11111111111']) {
    const rows = plain()
    rows[0] = row
    assert.throws(() => render(rows), /face_grid/)
  }
  // A uniform width of any size keeps working.
  assert.deepEqual(render(Array(8).fill('1')), skin())

  // 6 of 64 pixels (under 10%) are filled from the nearest usable pixel.
  const damaged = plain()
  damaged[0] = '222z0z11'
  damaged[1] = 'zzz11111'
  const repaired = render(damaged)
  assert.deepEqual(pixel(repaired, 3, 0), dark)
  assert.deepEqual(pixel(repaired, 4, 0), skinColor)
  assert.deepEqual(pixel(repaired, 5, 0), skinColor)
  for (let x = 0; x < 3; x++)
    assert.equal(pixel(repaired, x, 1)[3], 255, `x=${x}`)
  damaged[2] = 'z1111111'
  assert.throws(() => render(damaged), /palette/)
  assert.throws(() => render(Array(8).fill('zzzzzzzz')), /palette/)

  const outer = plain()
  outer[0] = '0z111111'
  const layered = render(outer, 'head.outer.front')
  assert.equal(pixel(layered, 0, 0, 'outer')[3], 0)
  // (1,0) is undefined: the closest usable pixel in scan order is used.
  assert.deepEqual(pixel(layered, 1, 0, 'outer'), [0, 0, 0, 0])
  assert.deepEqual(pixel(layered, 2, 0, 'outer'), skinColor)
  assert.throws(
    () => render(Array(8).fill('zzzzzzzz'), 'head.outer.front'),
    /palette/,
  )

  // Edits stay strict.
  const edit = {
    mode: 'edit',
    model: 'classic',
    current: encodePixels(skin()),
    selection: { part: 'head', layer: 'base', face: 'front' },
  }
  const editRows = (rows) =>
    applyDesign({ palette: design().palette, faces: { [face]: rows } }, edit)
  assert.ok(editRows(plain()))
  for (const [first, error] of [
    ['1111111', /face_grid/],
    ['1111111z', /palette/],
    ['11111110', /palette/],
  ]) {
    const rows = plain()
    rows[0] = first
    assert.throws(() => editRows(rows), error)
  }
})

test('bridge retries one quick transient failure and reports only the status', async (t) => {
  let statuses = []
  let calls = 0
  let clock = 0
  let delay = 0
  const signals = []
  t.mock.method(Date, 'now', () => clock)
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    signals.push(request.signal)
    calls++
    clock += delay
    const status = statuses.shift()
    if (status === 'throw') throw new Error('private network detail')
    return new Response(status === 200 ? '{}' : 'private upstream body', {
      status,
    })
  })
  const send = async (plan, elapsed = 0) => {
    statuses = [...plan]
    calls = 0
    delay = elapsed
    signals.length = 0
    const response = await skinBridge.fetch(
      new Request('https://skin-openai.internal/v1/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: 'muse-ember-1.0',
          ...modelInput(create()),
        }),
      }),
      { META_API_KEY_STORE: { get: async () => 'synthetic' } },
    )
    const body = await response.text()
    assert.equal(body.includes('private'), false)
    return [
      response.status,
      response.headers.get('x-skin-upstream-status'),
      calls,
    ]
  }
  for (const status of [429, 500, 502, 503, 504, 529]) {
    assert.deepEqual(await send([status, 200]), [200, null, 2])
    assert.equal(signals[0], signals[1])
  }
  assert.deepEqual(await send([503, 429]), [502, '429', 2])
  assert.deepEqual(await send([503, 200], 10_000), [200, null, 2])
  assert.deepEqual(await send([503, 200], 10_001), [502, '503', 1])
  assert.deepEqual(await send([400, 200]), [502, '400', 1])
  assert.deepEqual(await send(['throw', 200]), [502, null, 1])
  assert.deepEqual(await send([200]), [200, null, 1])
})

test('Pages classifies bridge failures from the numeric header alone', async (t) => {
  t.mock.method(console, 'error', () => {})
  t.mock.method(console, 'info', () => {})
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      success: true,
      hostname: 'asv.acecore.net',
      action: 'skin-maker',
    }),
  )
  for (const [header, expected] of [
    ['429', 'ai_rate_limited'],
    ['401', 'ai_upstream_4xx'],
    ['529', 'ai_upstream_5xx'],
    ['503 private', 'ai_bridge'],
    ['302', 'ai_bridge'],
    [null, 'ai_bridge'],
  ]) {
    const db = database()
    const response = await onRequest({
      env: {
        SKIN_MAKER_ENABLED: 'true',
        SKIN_AI_MODEL: 'muse-ember-1.0',
        SKIN_TURNSTILE_SECRET: 'synthetic',
        SKIN_QUOTA_SALT: 'synthetic',
        SKIN_TURNSTILE_SITE_KEY: 'synthetic',
        SKIN_OPENAI_SERVICE: {
          fetch: async () =>
            new Response('private', {
              status: 502,
              headers: header ? { 'X-Skin-Upstream-Status': header } : {},
            }),
        },
        SEARCH_RATE_LIMIT_DB: {
          prepare: (sql) => ({
            bind: (...args) => ({
              first: async () => db.prepare(sql).get(...args),
              run: async () => db.prepare(sql).run(...args),
            }),
          }),
        },
      },
      request: new Request('https://asv.acecore.net/api/skin-maker', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://asv.acecore.net',
          'cf-connecting-ip': '192.0.2.9',
        },
        body: JSON.stringify(create()),
      }),
    })
    assert.equal(response.status, 502)
    assert.equal((await response.json()).refunded, true)
    assert.equal(
      db.prepare('SELECT code FROM skin_maker_diagnostics').get().code,
      expected,
    )
    db.close()
  }
})

test('every locale offers four distinct prompt examples within the limit', () => {
  for (const locale of LOCALES) {
    const c = getSkinMakerUi(locale)
    for (const list of [c.promptExampleLabels, c.promptExamples]) {
      assert.equal(list.length, 4, locale)
      assert.equal(new Set(list).size, 4, locale)
      for (const text of list) assert.ok(text.trim(), locale)
    }
    for (const text of c.promptExamples)
      assert.ok(text.length <= PROMPT_LIMIT, locale)
    assert.ok(c.exampleNote && c.promptExamplesTitle, locale)
  }
})

test('the published example skin is the verified fixture', () => {
  const published = readFileSync(
    new URL(`../public${EXAMPLE_SKIN_URL}`, import.meta.url),
  )
  const fixture = readFileSync(
    new URL('./fixtures/skin-maker/text-classic.png', import.meta.url),
  )
  assert.deepEqual(published, fixture)
  validateSkin(readSkinPng(new Uint8Array(published), 'classic'), 'classic')
})

test('prompt examples never discard the visitor’s own text', () => {
  const examples = ['first', 'second']
  assert.equal(insertPromptExample('', 'second', examples), 'second')
  assert.equal(insertPromptExample(' \n ', 'second', examples), 'second')
  assert.equal(insertPromptExample('first', 'second', examples), 'second')
  assert.equal(
    insertPromptExample('my idea', 'second', examples),
    'my idea\nsecond',
  )
  const fits = 'a'.repeat(PROMPT_LIMIT - 'second'.length - 1)
  assert.equal(
    insertPromptExample(fits, 'second', examples)?.length,
    PROMPT_LIMIT,
  )
  assert.equal(insertPromptExample(`${fits}a`, 'second', examples), undefined)
})

test('generation scrolls only when the layout and visibility call for it', () => {
  const box = (top, bottom) => ({ top, bottom })
  assert.equal(isStacked(box(0, 900), box(922, 1500)), true)
  assert.equal(isStacked(box(0, 900), box(0, 700)), false)
  const view = box(72, 844)
  assert.equal(isMostlyVisible(box(200, 540), view), true)
  assert.equal(isMostlyVisible(box(800, 1140), view), false)
  assert.equal(isMostlyVisible(box(-200, 140), view), false)
  assert.equal(isNear(100, 84, 844), true)
  assert.equal(isNear(600, 84, 844), false)
  const safe = box(84, 744)
  assert.equal(revealDelta(box(100, 300), safe), 0)
  assert.equal(revealDelta(box(-600, -450), safe), -684)
  assert.equal(revealDelta(box(700, 850), safe), 106)
  assert.equal(revealDelta(box(200, 1200), safe), 116)
  assert.equal(revealDelta(box(50, 1200), safe), -34)
})
