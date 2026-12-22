import { readFileSync } from 'node:fs'
import { hashSourceText } from './translation-source-contract.mjs'
import { deltaRows } from './portal-delta-retry.mjs'

const model = 'muse-ember-1.1'
const validId = (id) =>
  typeof id === 'string' && /^resp_[a-zA-Z0-9_-]{1,180}$/u.test(id)
export function loadMetaRoute() {
  const catalog = JSON.parse(
    readFileSync(
      new URL(
        '../vendor/ai-model-router/aceserver-portal.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  const r = catalog.features?.['portal.translation.background']
  if (
    catalog.schema_version !== 1 ||
    r?.provider !== 'meta' ||
    r.profile !== 'text.background' ||
    r.api_model_id !== model ||
    r.execution_mode !== 'realtime' ||
    r.reasoning_effort !== 'max'
  )
    throw new Error('Invalid Portal Meta translation route.')
  return {
    provider: 'meta',
    model,
    effort: 'max',
    revision: catalog.policy_revision,
  }
}
export function isMetaRoute(route) {
  return (
    route?.provider === 'meta' &&
    route.model === model &&
    ['max', 'low'].includes(route.effort)
  )
}

function metadata(key, phase, inputHash, id) {
  return {
    portal_plan: key,
    portal_phase: phase,
    portal_input: inputHash,
    portal_row: id,
  }
}
function verify(response, expected) {
  if (
    !validId(response?.id) ||
    response.model !== model ||
    Object.entries(expected).some(([k, v]) => response.metadata?.[k] !== v)
  )
    throw new Error('Meta response identity mismatch.')
}

// Persist intent before each individual POST. A lost response or write leaves
// the dispatch locked. A racing worker must never infer failure from silence.
export async function dispatchMeta({ api, store, key, current, phase, input }) {
  const inputHash = hashSourceText(input)
  const rows = input
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  const operations = current.state.phases[phase]
  if (operations && operations.inputHash !== inputHash)
    throw new Error('Meta input changed.')
  if (operations?.id) return current
  const entries = { ...operations?.entries }
  async function save(complete = false) {
    const state = current.state
    const op = {
      inputHash,
      entries: { ...entries },
      ...(complete ? { id: 'meta' } : {}),
    }
    current = await store.write(
      key,
      { ...state, phases: { ...state.phases, [phase]: op } },
      current.sha,
    )
    return current
  }
  for (const { custom_id: id, body } of rows) {
    if (
      !/^\d+$/u.test(id) ||
      body.model !== model ||
      body.reasoning?.effort !== current.state.plan.route.effort ||
      body.background !== true ||
      body.store !== true
    )
      throw new Error('Invalid Meta request.')
    if (entries[id]) {
      if (entries[id].state === 'rejected' || validId(entries[id].responseId))
        continue
      throw new Error('Unconfirmed Meta request. Reconcile before resuming.')
    }
    entries[id] = { state: 'dispatching' }
    if (!(await save())) return null
    const expected = metadata(key, phase, inputHash, id)
    const response = await api.meta('/responses', {
      method: 'POST',
      body: { ...body, metadata: expected },
      statuses: [429],
    })
    if (response.status === 429) {
      entries[id] = { state: 'rejected' }
      if (!(await save())) return null
      // Leave all untouched rows for the next collection cycle.
      return null
    }
    const result = await response.json()
    if (
      !validId(result.id) ||
      result.background !== true ||
      ![
        'queued',
        'in_progress',
        'completed',
        'failed',
        'cancelled',
        'incomplete',
      ].includes(result.status) ||
      (result.model && result.model !== model)
    )
      throw new Error('Unconfirmed Meta acknowledgement.')
    // Some queued acknowledgements omit metadata. Binding is mandatory at collection.
    if (result.metadata)
      verify({ ...result, model: result.model ?? model }, expected)
    entries[id] = { responseId: result.id }
    if (!(await save()))
      throw new Error('Meta response journal conflict. Do not resend.')
  }
  return save(true)
}

export async function collectMeta(api, key, phase, operation, tasks) {
  const lines = []
  for (const { id } of tasks) {
    const entry = operation.entries?.[id]
    if (entry?.state === 'rejected') {
      lines.push({ custom_id: id, response: { status_code: 429 } })
      continue
    }
    if (!validId(entry?.responseId))
      throw new Error('Missing Meta response receipt.')
    const body = await (await api.meta('/responses/' + entry.responseId)).json()
    verify(body, metadata(key, phase, operation.inputHash, id))
    if (body.id !== entry.responseId)
      throw new Error('Meta response ID mismatch.')
    if (['queued', 'in_progress'].includes(body.status)) return null
    if (['failed', 'cancelled', 'incomplete'].includes(body.status)) {
      lines.push({ custom_id: id, error: { code: 'server_error' } })
      continue
    }
    if (body.status !== 'completed')
      throw new Error('Unknown Meta response status.')
    lines.push({ custom_id: id, response: { status_code: 200, body } })
  }
  return deltaRows(lines.map((x) => JSON.stringify(x)).join('\n'), tasks, model)
}
