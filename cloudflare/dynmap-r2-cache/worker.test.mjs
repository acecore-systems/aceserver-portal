import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'

import worker from './worker.ts'
import { INITIAL_VIEW_PATH, INITIAL_VIEW_SCRIPT } from './initial-view.ts'

const env = {
  SIGEN_BUCKET: {
    async get() {
      return null
    },
    async head() {
      return null
    },
  },
}

test('retired Season A only redirects entry points and never touches R2', async () => {
  const noStorage = new Proxy(
    {},
    {
      get() {
        assert.fail('retired map used storage')
      },
    },
  )
  const old = 'https://mc-map-season-a.acecore.net'
  for (const method of ['GET', 'HEAD']) {
    for (const path of [
      '/?worldname=world&x=3',
      '/index.html?redirect=https://example.org',
    ]) {
      const r = await worker.fetch(
        new Request(old + path, { method }),
        noStorage,
      )
      assert.equal(r.status, 301)
      assert.equal(
        r.headers.get('location'),
        'https://asv.acecore.net/world-map/',
      )
      assert.equal(r.headers.get('cache-control'), 'no-store')
    }
    for (const path of [
      '/standalone/dynmap_world.json',
      '/tiles/world/map.png',
      '/other',
    ]) {
      const r = await worker.fetch(
        new Request(old + path, { method }),
        noStorage,
      )
      assert.equal(r.status, 410)
      assert.equal(r.headers.get('location'), null)
      assert.equal(r.headers.get('cache-control'), 'no-store')
    }
  }
  assert.equal(
    (await worker.fetch(new Request(old, { method: 'POST' }), noStorage))
      .status,
    405,
  )
  const creative = await worker.fetch(
    new Request('https://mc-map-season-a-c.acecore.net/'),
    { SEASON_A_C_BUCKET: env.SIGEN_BUCKET },
  )
  assert.equal(creative.status, 404)
  assert.equal(creative.headers.get('x-dynmap-r2-cache'), 'MISS')
})

test('map responses prevent indexing while allowing link discovery', async () => {
  const response = await worker.fetch(
    new Request('https://mc-map-sigen.acecore.net/'),
    env,
  )

  assert.equal(response.status, 302)
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, follow')
})

test('robots.txt allows crawlers to render map assets', async () => {
  const response = await worker.fetch(
    new Request('https://mc-map-sigen.acecore.net/robots.txt'),
    env,
  )

  assert.equal(response.status, 200)
  assert.equal(
    response.headers.get('content-type'),
    'text/plain; charset=utf-8',
  )
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, follow')
  assert.equal(await response.text(), 'User-agent: *\nAllow: /\n')
})

test('missing map assets also carry the indexing directive', async () => {
  const response = await worker.fetch(
    new Request('https://mc-map-sigen.acecore.net/missing.js?worldname=world'),
    env,
  )

  assert.equal(response.status, 404)
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, follow')
})

test('initial-view script is served without accessing a map bucket', async () => {
  const response = await worker.fetch(
    new Request(`https://mc-map-sigen.acecore.net${INITIAL_VIEW_PATH}`),
    env,
  )
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /javascript/u)
  assert.equal(await response.text(), INITIAL_VIEW_SCRIPT)
})

test('only non-main index HTML is rewritten, including conditional requests', async () => {
  const html = '<html><head></head><body>map</body></html>'
  const bucket = {
    async get() {
      return { body: html, httpEtag: '"original"' }
    },
    async head() {
      return { httpEtag: '"original"' }
    },
  }
  const mapEnv = { MAIN_BUCKET: bucket, LOBBY_BUCKET: { ...bucket } }
  globalThis.HTMLRewriter = class {
    on(selector, handler) {
      assert.equal(selector, 'head')
      handler.element({ append: (value) => (this.script = value) })
      return this
    }
    async transform(response) {
      return new Response(
        (await response.text()).replace('</head>', this.script + '</head>'),
        response,
      )
    }
  }
  try {
    const main = await worker.fetch(
      new Request('https://mc-map-main.acecore.net/'),
      mapEnv,
    )
    assert.equal(await main.text(), html)
    for (const method of ['GET', 'HEAD']) {
      const lobby = await worker.fetch(
        new Request('https://mc-map-lobby.acecore.net/', {
          method,
          headers: { 'if-none-match': '"original"' },
        }),
        mapEnv,
      )
      assert.equal(lobby.status, 200)
      assert.equal(lobby.headers.get('etag'), null)
      const body = await lobby.text()
      if (method === 'GET') assert.ok(body.includes(INITIAL_VIEW_PATH))
      else assert.equal(body, '')
    }
  } finally {
    delete globalThis.HTMLRewriter
  }
})

function initialViewHarness(options = {}) {
  let now = 0
  let zoom = 0
  let center = { lat: 0, lng: 0 }
  let pending = options.pending ?? false
  const timers = new Map()
  const listeners = new Map()
  const zooms = []
  const bounds = {
    left: 0,
    top: 0,
    right: 1280,
    bottom: 720,
    width: 1280,
    height: 720,
  }
  const tile = {
    get complete() {
      return !pending
    },
    naturalWidth: 512,
    src: options.src ?? 'https://mc-map-lobby.acecore.net/tiles/world/map.jpg',
    getBoundingClientRect: () => options.tileBounds ?? bounds,
  }
  const map = {
    getZoom: () => zoom,
    getMaxZoom: () => options.maxZoom ?? 8,
    getCenter: () => center,
    getContainer: () => ({
      getBoundingClientRect: () => bounds,
      querySelectorAll: () => (options.noTiles ? [] : [tile]),
    }),
    setZoom(value) {
      zoom = value
      // Leaflet may round a center when changing the pixel origin.
      center = { lat: center.lat + 0.001, lng: center.lng }
      zooms.push(value)
    },
  }
  const dynmap = { map, maptype: {}, followingPlayer: '' }
  const context = {
    location: new URL(
      'https://mc-map-lobby.acecore.net/' + (options.search ?? ''),
    ),
    window: { dynmap },
    URL,
    URLSearchParams,
    Date: { now: () => now },
    setTimeout(fn) {
      const id = Symbol()
      timers.set(id, fn)
      return id
    },
    clearTimeout(id) {
      timers.delete(id)
    },
    document: {
      addEventListener(type, fn) {
        listeners.set(type, fn)
      },
      removeEventListener(type) {
        listeners.delete(type)
      },
      createElement() {
        return {
          getContext: () => ({
            fillRect() {},
            drawImage() {},
            getImageData() {
              if (options.tainted) throw Error('SecurityError')
              const data = new Uint8ClampedArray(96 * 72 * 4)
              const occupied = Math.floor(
                (options.occupancy?.(zoom) ?? 0.01) * 96 * 72,
              )
              for (let i = 0; i < occupied * 4; i += 4)
                data.set([70, 90, 50, 255], i)
              return { data }
            },
          }),
        }
      },
    },
  }
  vm.runInNewContext(INITIAL_VIEW_SCRIPT, context)
  return {
    zooms,
    step(count = 1) {
      for (let i = 0; i < count; i++) {
        now += 200
        const callbacks = [...timers.values()]
        timers.clear()
        callbacks.forEach((fn) => fn())
      }
    },
    input(type) {
      listeners.get(type)?.()
    },
    ready() {
      pending = false
    },
    pan() {
      center = { lat: 1, lng: 1 }
    },
    changeLayer() {
      dynmap.maptype = {}
    },
    timers,
  }
}

test('sparse maps zoom at most four steps and tolerate own center rounding', () => {
  const h = initialViewHarness()
  h.step(80)
  assert.deepEqual(h.zooms, [1, 2, 3, 4])
  assert.equal(h.timers.size, 0)
})

test('the first useful terrain size and the map max zoom stop adjustment', () => {
  const filled = initialViewHarness({
    occupancy: (z) => (z === 2 ? 0.4 : 0.01),
  })
  filled.step(80)
  assert.deepEqual(filled.zooms, [1, 2])
  const limited = initialViewHarness({ maxZoom: 1 })
  limited.step(80)
  assert.deepEqual(limited.zooms, [1])
})

test('explicit locations and tracking links always preserve their requested view', () => {
  for (const search of [
    '?zoom=0',
    '?x=0',
    '?y=64',
    '?z=-1',
    '?playername=test',
    '#location',
  ]) {
    const h = initialViewHarness({ search })
    h.step(80)
    assert.deepEqual(h.zooms, [])
  }
})

test('manual input, external panning and map switches cancel pending adjustment', () => {
  for (const type of [
    'pointerdown',
    'wheel',
    'touchstart',
    'keydown',
    'pan',
    'layer',
  ]) {
    const h = initialViewHarness()
    if (type === 'pan') h.pan()
    else if (type === 'layer') h.changeLayer()
    else h.input(type)
    h.step(80)
    assert.deepEqual(h.zooms, [])
  }
})

test('pending tiles wait, and permanent failures, absent terrain or tainted canvas never zoom', () => {
  const waiting = initialViewHarness({ pending: true })
  waiting.step(4)
  assert.deepEqual(waiting.zooms, [])
  waiting.ready()
  waiting.step(30)
  assert.deepEqual(waiting.zooms, [1, 2, 3, 4])
  for (const options of [
    { pending: true },
    { noTiles: true },
    { occupancy: () => 0 },
    { src: 'https://mc-map-lobby.acecore.net/images/blank.png' },
    { src: 'https://example.net/tiles/world/map.jpg' },
    { tainted: true },
  ]) {
    const h = initialViewHarness(options)
    h.step(80)
    assert.deepEqual(h.zooms, [])
    assert.equal(h.timers.size, 0)
  }
})

test('a missing peripheral quadrant is allowed only with a healthy center and enough coverage', () => {
  const healthy = initialViewHarness({
    tileBounds: {
      left: 480,
      right: 1280,
      top: 0,
      bottom: 720,
      width: 800,
      height: 720,
    },
  })
  healthy.step(80)
  assert.deepEqual(healthy.zooms, [1, 2, 3, 4])
  for (const left of [550, 650]) {
    const missing = initialViewHarness({
      tileBounds: {
        left,
        right: 1280,
        top: 0,
        bottom: 720,
        width: 1280 - left,
        height: 720,
      },
    })
    missing.step(80)
    assert.deepEqual(missing.zooms, [])
  }
})

const sigenMap = 'https://mc-map-sigen.acecore.net'
const bundleGeneration = 'sigen-test-01'
const bundleKey = `standalone/_dynmap-world-bundle/${bundleGeneration}.json`

function bundleFixture() {
  const capturedAt = Date.now()
  const update = {
    timestamp: capturedAt,
    servertime: 23199,
    hasStorm: true,
    isThundering: false,
    players: [{ name: 'テスト', world: 'world', x: 9.25 }],
    updates: [{ type: 'chat', timestamp: capturedAt - 12, message: '"例"' }],
  }
  return {
    version: 1,
    capturedAt,
    intervalMs: 60000,
    worlds: {
      world: JSON.stringify(update, null, 1),
      nether: JSON.stringify({ ...update, servertime: 77, hasStorm: false }),
    },
  }
}

function testBundleEnv(
  makeObject,
  generations = `mc-map-sigen.acecore.net=${bundleGeneration}`,
) {
  const requests = []
  const bucket = {
    async get(key, options) {
      requests.push({ key, options })
      if (key === bundleKey) return makeObject()
      return { body: 'legacy', httpEtag: '"old"' }
    },
    async head(key) {
      requests.push({ key, head: true })
      return { httpEtag: '"old"' }
    },
  }
  return {
    requests,
    env: {
      SIGEN_BUCKET: bucket,
      RPG_BUCKET: bucket,
      DYNMAP_WORLD_BUNDLE_GENERATIONS: generations,
    },
  }
}

function bundleObject(bundle) {
  const body = new TextEncoder().encode(JSON.stringify(bundle))
  return {
    size: body.length,
    async arrayBuffer() {
      return body.buffer
    },
  }
}

test('bundled GET uses the existing URL and preserves exact JSON fields and bytes', async () => {
  const bundle = bundleFixture()
  const { env, requests } = testBundleEnv(() => bundleObject(bundle))
  for (const world of ['world', 'nether']) {
    const response = await worker.fetch(
      new Request(
        `${sigenMap}/standalone/dynmap_${world}.json?_=${Date.now()}`,
      ),
      env,
    )
    assert.equal(response.status, 200)
    assert.equal(await response.text(), bundle.worlds[world])
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('x-robots-tag'), 'noindex, follow')
  }
  assert.deepEqual(
    requests,
    Array(2).fill({
      key: bundleKey,
      options: { range: { offset: 0, length: 524289 } },
    }),
  )
})

test('legacy remains the default and unrelated paths and hosts never read the bundle', async () => {
  const { env, requests } = testBundleEnv(() =>
    assert.fail('unexpected bundle read'),
  )
  for (const url of [
    `${sigenMap}/standalone/dynmap_config.json`,
    `${sigenMap}/standalone/dynmap_webchat.json`,
    `${sigenMap}/tiles/_markers_/marker_world.json`,
    'https://mc-map-rpg.acecore.net/standalone/dynmap_world.json',
  ]) {
    assert.equal(
      await (await worker.fetch(new Request(url), env)).text(),
      'legacy',
    )
  }
  delete env.DYNMAP_WORLD_BUNDLE_GENERATIONS
  assert.equal(
    await (
      await worker.fetch(
        new Request(`${sigenMap}/standalone/dynmap_world.json`),
        env,
      )
    ).text(),
    'legacy',
  )
  assert.equal(requests.length, 5)
})

test('the bundle namespace is inaccessible with mode off or on, including encoded keys', async () => {
  const { env, requests } = testBundleEnv(() =>
    assert.fail('unexpected bundle read'),
  )
  for (const generators of [env.DYNMAP_WORLD_BUNDLE_GENERATIONS, undefined]) {
    env.DYNMAP_WORLD_BUNDLE_GENERATIONS = generators
    for (const path of [
      bundleKey,
      bundleKey.replace('/', '%2F'),
      bundleKey.split('/').slice(0, -1).join('/'),
    ]) {
      for (const method of ['HEAD', 'GET']) {
        const response = await worker.fetch(
          new Request(`${sigenMap}/${path}`, { method }),
          env,
        )
        assert.equal(response.status, 404)
        assert.equal(response.headers.get('cache-control'), 'no-store')
      }
    }
  }
  assert.deepEqual(requests, [])
})

test('HEAD, conditional GET, old ETag and the next publication preserve cache semantics', async () => {
  let bundle = bundleFixture()
  const { env, requests } = testBundleEnv(() => bundleObject(bundle))
  const url = `${sigenMap}/standalone/dynmap_world.json`
  const head = await worker.fetch(new Request(url, { method: 'HEAD' }), env)
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
  const etag = head.headers.get('etag')
  assert.match(etag, /^"[a-f0-9]{64}"$/u)
  for (const [headers, expected] of [
    [{ 'if-none-match': `W/${etag}` }, 304],
    [{ 'if-modified-since': new Date().toUTCString() }, 200],
    [
      {
        'if-none-match': '"legacy"',
        'if-modified-since': new Date().toUTCString(),
      },
      200,
    ],
  ]) {
    const response = await worker.fetch(new Request(url, { headers }), env)
    assert.equal(response.status, expected)
    assert.equal(response.headers.get('cache-control'), 'no-store')
  }
  const next = JSON.parse(bundle.worlds.world)
  next.servertime++
  bundle = { ...bundle, worlds: { world: JSON.stringify(next) } }
  const response = await worker.fetch(
    new Request(url, { headers: { 'if-none-match': etag } }),
    env,
  )
  assert.equal(response.status, 200)
  assert.equal(await response.text(), bundle.worlds.world)
  assert.equal(requests.length, 5)
  assert.ok(requests.every(({ key }) => key === bundleKey))
})

test('no valid bundle or present world fails closed without reading stale individual JSON', async () => {
  const valid = bundleFixture()
  const protectedWorld = JSON.stringify({
    ...JSON.parse(valid.worlds.world),
    protected: true,
  })
  const wrongTimestamp = JSON.stringify({
    ...JSON.parse(valid.worlds.world),
    timestamp: valid.capturedAt - 60000,
  })
  const worlds = Object.fromEntries(
    Array.from({ length: 65 }, (_, i) => [`world${i}`, valid.worlds.world]),
  )
  let oversizedRead = false
  const cases = [
    [null, 503],
    [new Error('temporary R2 transport failure'), 503],
    [bundleObject({ ...valid, capturedAt: Date.now() - 136000 }), 503],
    [bundleObject({ ...valid, capturedAt: Date.now() + 16000 }), 503],
    [bundleObject({ ...valid, intervalMs: 61000 }), 503],
    [bundleObject({ ...valid, version: 2 }), 503],
    [bundleObject({ version: 1, unavailable: true }), 503],
    [bundleObject({ ...valid, worlds: { world: '{bad' } }), 503],
    [bundleObject({ ...valid, worlds: { world: protectedWorld } }), 503],
    [bundleObject({ ...valid, worlds: { world: wrongTimestamp } }), 503],
    [bundleObject({ ...valid, worlds }), 503],
    [
      {
        size: 524289,
        async arrayBuffer() {
          oversizedRead = true
          return new ArrayBuffer(0)
        },
      },
      503,
    ],
    [{ ...bundleObject(valid), size: 1 }, 503],
    [bundleObject({ ...valid, worlds: {} }), 404],
  ]
  for (const [object, status] of cases) {
    const { env, requests } = testBundleEnv(() => {
      if (object instanceof Error) throw object
      return object
    })
    const response = await worker.fetch(
      new Request(`${sigenMap}/standalone/dynmap_world.json`),
      env,
    )
    assert.equal(response.status, status)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(await response.text(), '')
    assert.deepEqual(
      requests.map(({ key }) => key),
      [bundleKey],
    )
  }
  assert.equal(oversizedRead, false)
})

test('a previous generation and invalid targeted configuration cannot return an old snapshot', async () => {
  for (const [config, attempts] of [
    ['mc-map-sigen.acecore.net=new-generation', 1],
    ['mc-map-sigen.acecore.net=short', 0],
    [
      `mc-map-sigen.acecore.net=${bundleGeneration},mc-map-sigen.acecore.net=new-generation`,
      0,
    ],
  ]) {
    const { env, requests } = testBundleEnv(
      () => assert.fail('wrong generation'),
      config,
    )
    env.SIGEN_BUCKET.get = async (key) => {
      requests.push({ key })
      return null
    }
    const response = await worker.fetch(
      new Request(`${sigenMap}/standalone/dynmap_world.json`),
      env,
    )
    assert.equal(response.status, 503)
    assert.equal(requests.length, attempts)
    assert.ok(requests.every(({ key }) => key.endsWith('/new-generation.json')))
  }
})
