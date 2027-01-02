import { resolveMetaSkinDesignModel } from '../../config/skin-design-model.ts'

type Env = { META_API_KEY_STORE?: { get(): Promise<string> } }

const MAX_BODY_BYTES = 1_000_000
const MAX_RESPONSE_BYTES = 512_000
// Pages keeps sending 12,000 (the only accepted value); the ceiling is raised
// here so that Pages and this Worker can be deployed in either order.
const UPSTREAM_MAX_TOKENS = 24_000
const RETRYABLE_STATUSES = [429, 500, 502, 503, 504, 529]
const RETRY_WITHIN_MS = 10_000
const RETRY_DELAY_MS = 1_500

function isContent(value: unknown): boolean {
  if (typeof value === 'string') return value.length <= 30_000
  if (!Array.isArray(value) || value.length < 1 || value.length > 3)
    return false
  return value.every((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false
    const part = item as Record<string, unknown>
    if (part.type === 'text')
      return typeof part.text === 'string' && part.text.length <= 30_000
    if (part.type !== 'image_url') return false
    const image = part.image_url
    return (
      !!image &&
      typeof image === 'object' &&
      !Array.isArray(image) &&
      typeof (image as Record<string, unknown>).url === 'string' &&
      (image as { url: string }).url.startsWith('data:image/png;base64,') &&
      (image as { url: string }).url.length <= 900_000
    )
  })
}

function isSkinRequest(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const body = value as Record<string, unknown>
  const messages = body.messages
  return (
    Object.keys(body).every((key) =>
      [
        'model',
        'messages',
        'max_completion_tokens',
        'reasoning_effort',
        'store',
        'stream',
      ].includes(key),
    ) &&
    body.max_completion_tokens === 12_000 &&
    body.reasoning_effort === 'medium' &&
    body.store === false &&
    body.stream === false &&
    Array.isArray(messages) &&
    messages.length === 1 &&
    messages[0]?.role === 'user' &&
    isContent(messages[0]?.content)
  )
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (
      request.method !== 'POST' ||
      new URL(request.url).pathname !== '/v1/chat'
    )
      return new Response(null, { status: 404 })
    if (
      request.headers.get('content-type') !== 'application/json' ||
      Number(request.headers.get('content-length')) > MAX_BODY_BYTES
    )
      return new Response(null, { status: 400 })
    const body = await request.text()
    if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES)
      return new Response(null, { status: 413 })
    let parsed: unknown
    try {
      parsed = JSON.parse(body)
    } catch {
      return new Response(null, { status: 400 })
    }
    if (!isSkinRequest(parsed)) return new Response(null, { status: 400 })
    const model = resolveMetaSkinDesignModel(parsed.model)
    if (!model) return new Response(null, { status: 400 })

    let apiKey: string
    try {
      apiKey = (await env.META_API_KEY_STORE?.get())?.trim() || ''
    } catch {
      apiKey = ''
    }
    if (!apiKey) return new Response(null, { status: 503 })

    try {
      // Both attempts share one deadline.
      const signal = AbortSignal.timeout(240_000)
      const send = () =>
        fetch('https://api.meta.ai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...parsed,
            model,
            max_completion_tokens: UPSTREAM_MAX_TOKENS,
          }),
          signal,
        })
      const started = Date.now()
      let response = await send()
      if (
        RETRYABLE_STATUSES.includes(response.status) &&
        Date.now() - started <= RETRY_WITHIN_MS
      ) {
        await response.body?.cancel()
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
        response = await send()
      }
      if (!response.ok) {
        await response.body?.cancel()
        // Only the numeric status leaves this Worker, never the upstream body.
        return new Response(null, {
          status: 502,
          headers: { 'X-Skin-Upstream-Status': String(response.status) },
        })
      }
      const text = await response.text()
      if (text.length > MAX_RESPONSE_BYTES)
        return new Response(null, { status: 502 })
      return new Response(text, {
        headers: {
          'Cache-Control': 'no-store',
          'Content-Type': 'application/json',
        },
      })
    } catch {
      return new Response(null, { status: 502 })
    }
  },
} satisfies ExportedHandler<Env>
