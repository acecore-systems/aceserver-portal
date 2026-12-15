import {
  timeAttackEnabled,
  timeAttackJson,
  type TimeAttackEnv,
} from '../../../_lib/time-attack.ts'
import { fetchSkinPng, renderHeadPng } from '../../../_lib/time-attack-head.ts'

export const onRequest: PagesFunction<TimeAttackEnv, 'file'> = async (
  context,
) => {
  const { request, env, params } = context
  if (request.method !== 'GET')
    return timeAttackJson({ error: 'method' }, 405, { Allow: 'GET' })
  if (!timeAttackEnabled(env)) return timeAttackJson({ error: 'disabled' }, 503)
  const file = Array.isArray(params.file) ? '' : (params.file ?? '')
  const match = /^([0-9a-f]{32,64})\.png$/.exec(file)
  if (!match) return timeAttackJson({ error: 'not_found' }, 404)
  const hash = match[1]
  const cacheKey = new Request(
    new URL(`/api/time-attack/head/${hash}.png`, request.url),
  )
  const cache = typeof caches !== 'undefined' ? caches.default : undefined
  const cached = await cache?.match(cacheKey)
  if (cached) return cached
  let png: Uint8Array
  try {
    png = renderHeadPng(await fetchSkinPng(hash))
  } catch {
    // Upstream failures and unsupported skins both fall back to the default icon on the page.
    return timeAttackJson({ error: 'not_found' }, 404)
  }
  const response = new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
  if (cache) context.waitUntil(cache.put(cacheKey, response.clone()))
  return response
}
