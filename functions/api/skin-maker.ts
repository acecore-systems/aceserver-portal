import {
  resolveMetaSkinDesignModel,
  selectedSkinDesignModel,
} from '../../config/skin-design-model.ts'
import {
  failureCode,
  skinDiagnostics,
  type SkinStage,
} from '../_lib/skin-diagnostics.ts'
import { encode } from 'fast-png'
import {
  issueStoreTicket,
  storeAvailable,
  readStoreTicket,
  pixelHash,
} from '../_lib/skin-store.ts'
import {
  applyDesign,
  buildPrompt,
  decodePixels,
  encodePixels,
  isWorkersSkinModel,
  requestSchema,
  validateEdit,
  type SkinRequest,
} from '../../src/lib/skin-maker.ts'

// Optional secrets are configured only when enabling this feature. Existing CMS
// deployments must not require a new secret while the feature is disabled.
type SkinEnv = Env & {
  SKIN_TURNSTILE_SECRET?: string
  SKIN_QUOTA_SALT?: string
  SKIN_AI_MODEL?: string
  SKIN_OPENAI_SERVICE?: Fetcher
}
const MAX_BODY = 450_000
export const MAX_TOKENS = 12_000
function configuredModel(value: string | undefined): string {
  return value?.trim() || selectedSkinDesignModel() || ''
}
function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  })
}
function available(env: SkinEnv) {
  const model = configuredModel(env.SKIN_AI_MODEL)
  return (
    String(env.SKIN_MAKER_ENABLED) === 'true' &&
    !!env.SKIN_TURNSTILE_SECRET &&
    !!env.SKIN_QUOTA_SALT &&
    (isWorkersSkinModel(model)
      ? !!env.AI
      : !!resolveMetaSkinDesignModel(model) && !!env.SKIN_OPENAI_SERVICE) &&
    !!env.SEARCH_RATE_LIMIT_DB &&
    !!env.SKIN_TURNSTILE_SITE_KEY
  )
}

async function generateDesign(
  env: SkinEnv,
  input: SkinRequest,
): Promise<unknown> {
  const model = configuredModel(env.SKIN_AI_MODEL)
  if (isWorkersSkinModel(model)) {
    return (
      env.AI.run as (
        model: string,
        input: unknown,
        options: unknown,
      ) => Promise<unknown>
    )(model, modelInput(input), {
      signal: AbortSignal.timeout(240_000),
    })
  }
  const metaModel = resolveMetaSkinDesignModel(model)
  if (!metaModel || !env.SKIN_OPENAI_SERVICE)
    throw new Error('ai_configuration')
  const response = await env.SKIN_OPENAI_SERVICE.fetch(
    'https://skin-openai.internal/v1/chat',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model: metaModel, ...modelInput(input) }),
      signal: AbortSignal.timeout(240_000),
    },
  )
  if (!response.ok) {
    await response.body?.cancel()
    throw new Error('ai_provider')
  }
  const body = await response.text()
  if (body.length > 512_000) throw new Error('ai_response_size')
  return JSON.parse(body)
}
const onRequestGet: PagesFunction<SkinEnv> = async ({ env }) =>
  json({
    enabled: available(env),
    siteKey: available(env) ? env.SKIN_TURNSTILE_SITE_KEY : null,
  })

export async function readBody(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    throw new Error('content_type')
  if (Number(request.headers.get('content-length')) > MAX_BODY || !request.body)
    throw new Error('body')
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > MAX_BODY) {
        await reader.cancel()
        throw new Error('body')
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return JSON.parse(new TextDecoder().decode(bytes))
}

export function pngUrl(pixels: Uint8Array, width = 64, height = 64) {
  return (
    'data:image/png;base64,' +
    encodePixels(encode({ width, height, data: pixels, channels: 4, depth: 8 }))
  )
}
export function modelInput(request: SkinRequest) {
  const content: (
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string } }
  )[] = [{ type: 'text', text: buildPrompt(request) }]
  if (request.mode === 'edit') {
    content.push({
      type: 'image_url',
      image_url: { url: pngUrl(decodePixels(request.current, 64, 64)) },
    })
  } else if (request.reference) {
    const r = request.reference
    content.push(
      { type: 'text', text: 'Appearance reference:' },
      {
        type: 'image_url',
        image_url: {
          url: pngUrl(
            decodePixels(r.pixels, r.width, r.height),
            r.width,
            r.height,
          ),
        },
      },
    )
  }
  return {
    messages: [
      {
        role: 'user' as const,
        content:
          content.length === 1
            ? content[0].type === 'text'
              ? content[0].text
              : content
            : content,
      },
    ],
    max_completion_tokens: MAX_TOKENS,
    reasoning_effort: 'medium' as const,
    store: false,
    stream: false as const,
  }
}
export function parseCompletion(raw: unknown): unknown {
  const output = raw as {
    choices?: { finish_reason?: string; message?: { content?: string } }[]
    response?: string
  }
  const choice = output?.choices?.[0]
  if (choice?.finish_reason && choice.finish_reason !== 'stop')
    throw new Error('incomplete')
  const value = choice?.message?.content ?? output?.response
  if (typeof value !== 'string' || value.length > 100_000)
    throw new Error('completion')
  const trimmed = value.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/)
  return JSON.parse(fenced ? fenced[1] : trimmed)
}

export const RESERVE_SQL = `INSERT INTO skin_maker_usage (id, day, client, created)
SELECT ?, ?, ?, ? WHERE
(SELECT count(*) FROM skin_maker_usage WHERE day = ?) < 100 AND
(SELECT count(*) FROM skin_maker_usage WHERE day = ? AND client = ?) < 5 AND
(SELECT count(*) FROM skin_maker_usage WHERE client = ? AND created > ?) = 0
RETURNING id`

const onRequestPost: PagesFunction<SkinEnv> = async ({ request, env }) => {
  const requestId = crypto.randomUUID()
  const diagnostics = skinDiagnostics(env.SEARCH_RATE_LIMIT_DB, requestId)
  let stage: SkinStage = 'request'
  const fail = async (error: string, status: number, code = error) => {
    await diagnostics.record(stage, code, status)
    return json({ error, requestId }, status)
  }
  const origin = new URL(request.url).origin
  if (
    request.headers.get('origin') !== origin ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  )
    return fail('forbidden', 403)
  if (!available(env)) return fail('unavailable', 503)
  let input: SkinRequest
  let publishable = true
  try {
    input = requestSchema.parse(await readBody(request))
    if (input.mode === 'edit') {
      const current = validateEdit(input)
      publishable = false
      if (input.storeTicket) {
        const ticket = await readStoreTicket(
          input.storeTicket,
          env.SKIN_QUOTA_SALT!,
          origin,
          'publish',
        )
        if (
          ticket.model !== input.model ||
          ticket.hash !== (await pixelHash(current))
        )
          throw new Error('ticket')
        publishable = true
      }
    } else if (input.reference)
      decodePixels(
        input.reference.pixels,
        input.reference.width,
        input.reference.height,
      )
  } catch {
    return fail('invalid_request', 400)
  }
  const ip = request.headers.get('cf-connecting-ip')
  if (!ip) return fail('unavailable', 503)
  try {
    stage = 'verification'
    const verification = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: new URLSearchParams({
          secret: env.SKIN_TURNSTILE_SECRET!,
          response: input.token,
          remoteip: ip,
        }),
        signal: AbortSignal.timeout(10_000),
      },
    )
    if (!verification.ok) return fail('verification', 403)
    const result = (await verification.json()) as {
      success?: boolean
      hostname?: string
      action?: string
    }
    if (
      !result.success ||
      result.hostname !== new URL(origin).hostname ||
      result.action !== 'skin-maker'
    )
      return fail('verification', 403)
    stage = 'quota'
    const day = new Date().toISOString().slice(0, 10)
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(env.SKIN_QUOTA_SALT!),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    )
    const signature = await crypto.subtle.sign(
      'HMAC',
      key,
      new TextEncoder().encode(ip),
    )
    const client = encodePixels(new Uint8Array(signature))
    const now = Math.floor(Date.now() / 1000)
    // One SQLite statement makes all quota checks and reservation atomic across PoPs.
    const reservation = await env.SEARCH_RATE_LIMIT_DB.prepare(RESERVE_SQL)
      .bind(
        crypto.randomUUID(),
        day,
        client,
        now,
        day,
        day,
        client,
        client,
        now - 60,
      )
      .first()
    if (!reservation) return fail('rate_limit', 429)
    diagnostics.reserve()
    stage = 'cleanup'
    await diagnostics.record(stage, 'started', 0)
    await env.SEARCH_RATE_LIMIT_DB.prepare(
      'DELETE FROM skin_maker_usage WHERE created < ?',
    )
      .bind(now - 172800)
      .run()
    // No automatic retries: failed/refused/incomplete requests consume a reservation.
    stage = 'ai'
    await diagnostics.record(stage, 'started', 0)
    const raw = await generateDesign(env, input)
    stage = 'completion'
    const design = parseCompletion(raw)
    if (
      design &&
      typeof design === 'object' &&
      'refused' in design &&
      design.refused === true
    )
      return fail('refused', 422)
    stage = 'design'
    const output = applyDesign(design, input)
    stage = 'response'
    const storeTicket =
      storeAvailable(env) && publishable
        ? await issueStoreTicket(
            requestId,
            input.model,
            output.pixels,
            origin,
            env.SKIN_QUOTA_SALT!,
          )
        : null
    const response = json({
      requestId,
      pixels: encodePixels(output.pixels),
      changed: output.changed,
      model: input.model,
      storeTicket,
    })
    await diagnostics.record(stage, 'success', 200)
    return response
  } catch (error) {
    return fail('generation_failed', 502, failureCode(stage, error))
  }
}

export const onRequest: PagesFunction<SkinEnv> = async (context) => {
  if (context.request.method === 'GET') return onRequestGet(context)
  if (context.request.method === 'POST') return onRequestPost(context)
  return json({ error: 'method' }, 405)
}
