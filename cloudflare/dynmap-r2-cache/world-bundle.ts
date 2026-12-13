export const WORLD_BUNDLE_PREFIX = 'standalone/_dynmap-world-bundle/'
const MAX_BYTES = 512 * 1024
const MAX_WORLDS = 64
const MAX_CLOCK_SKEW_MS = 15_000
const GENERATION = /^[A-Za-z0-9_-]{8,48}$/u
const WORLD = /^[A-Za-z0-9_.-]{1,128}$/u
const WORLD_KEY = /^standalone\/dynmap_(.+)\.json$/u
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
const encoder = new TextEncoder()

export function isBundleNamespace(key: string): boolean {
  return (
    key === WORLD_BUNDLE_PREFIX.slice(0, -1) ||
    key.startsWith(WORLD_BUNDLE_PREFIX)
  )
}

export function bundleGeneration(
  entries: string | undefined,
  host: string,
): string | null | undefined {
  const matches = (entries ?? '')
    .split(',')
    .map((entry) => entry.trim().split('='))
    .filter(([name]) => name === host)
  if (matches.length === 0) return undefined
  const [, generation, extra] = matches[0]
  return matches.length === 1 &&
    extra === undefined &&
    generation &&
    GENERATION.test(generation)
    ? generation
    : null
}

export function worldNameForKey(key: string): string | undefined {
  const name = WORLD_KEY.exec(key)?.[1]
  return name && name !== 'config' && name !== 'webchat' ? name : undefined
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

export function unavailable(): Response {
  return new Response(null, {
    status: 503,
    headers: {
      'cache-control': 'no-store',
      'x-dynmap-r2-cache': 'UNAVAILABLE',
    },
  })
}

function publishedAt(
  bundle: Record<string, unknown>,
  now: number,
): number | null {
  const { capturedAt, intervalMs } = bundle
  if (
    bundle.version !== 1 ||
    bundle.unavailable !== undefined ||
    !integer(capturedAt) ||
    !integer(intervalMs) ||
    intervalMs < 1000 ||
    intervalMs > 60_000 ||
    capturedAt > now + MAX_CLOCK_SKEW_MS ||
    now - capturedAt > 2 * intervalMs + MAX_CLOCK_SKEW_MS
  ) {
    return null
  }
  return capturedAt
}

export async function serveBundledWorld(
  request: Request,
  bucket: R2Bucket,
  generation: string,
  world: string,
): Promise<Response> {
  try {
    // One Class B operation, including HEAD and conditional requests. The range
    // keeps even accidentally oversized objects from reaching the Worker intact.
    const key = `${WORLD_BUNDLE_PREFIX}${generation}.json`
    const stored = await bucket.get(key, {
      range: { offset: 0, length: MAX_BYTES + 1 },
    })
    if (
      !stored ||
      !integer(stored.size) ||
      stored.size < 1 ||
      stored.size > MAX_BYTES
    ) {
      return unavailable()
    }
    const bytes = await stored.arrayBuffer()
    if (bytes.byteLength !== stored.size) return unavailable()
    const bundle: unknown = JSON.parse(decoder.decode(bytes))
    if (!object(bundle)) return unavailable()

    const capturedAt = publishedAt(bundle, Date.now())
    const { worlds } = bundle
    if (capturedAt === null || !object(worlds)) return unavailable()
    const names = Object.keys(worlds)
    if (
      names.length > MAX_WORLDS ||
      names.some(
        (name) => !WORLD.test(name) || name === 'config' || name === 'webchat',
      )
    ) {
      return unavailable()
    }
    if (!Object.hasOwn(worlds, world)) {
      return new Response(null, {
        status: 404,
        headers: { 'cache-control': 'no-store', 'x-dynmap-r2-cache': 'MISS' },
      })
    }

    const body = worlds[world]
    if (typeof body !== 'string') return unavailable()
    const update: unknown = JSON.parse(body)
    if (
      !object(update) ||
      Object.hasOwn(update, 'protected') ||
      update.timestamp !== capturedAt ||
      !integer(update.servertime) ||
      typeof update.hasStorm !== 'boolean' ||
      typeof update.isThundering !== 'boolean' ||
      !Array.isArray(update.players) ||
      !Array.isArray(update.updates)
    ) {
      return unavailable()
    }

    const payload = encoder.encode(body)
    const hash = await crypto.subtle.digest('SHA-256', payload)
    const hex = Array.from(new Uint8Array(hash), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    const etag = `"${hex}"`
    const ifNoneMatch = request.headers.get('if-none-match')
    // A timestamp-only validator from individual mode must not suppress the first bundled body.
    const notModified =
      ifNoneMatch
        ?.split(',')
        .some(
          (tag) =>
            tag.trim() === '*' || tag.trim().replace(/^W\//u, '') === etag,
        ) ?? false

    return new Response(
      request.method === 'HEAD' || notModified ? null : payload,
      {
        status: notModified ? 304 : 200,
        headers: {
          'cache-control': 'no-store',
          'content-type': 'application/json',
          etag,
          'x-dynmap-r2-cache': 'HIT',
        },
      },
    )
  } catch {
    return unavailable()
  }
}
