import {
  batchRequests,
  parseOutput,
  requiresInference,
} from './portal-batch-plan.mjs'
import { validateDeltaValue } from './portal-delta.mjs'
import { hashSourceText } from './translation-source-contract.mjs'

// An unknown outcome is never permission to issue another paid request.
export function deltaRows(raw, tasks, model) {
  const pending = new Map(tasks.map((t) => [t.id, t]))
  const output = Object.create(null)
  for (const line of raw.trim().split('\n').filter(Boolean)) {
    const row = JSON.parse(line)
    const task = pending.get(row.custom_id)
    if (!task) throw new Error('Unknown or duplicate delta result.')
    pending.delete(task.id)
    const response = row.response
    if (
      ['batch_expired', 'request_timeout', 'server_error'].includes(
        row.error?.code,
      ) &&
      !response
    )
      continue
    if ([408, 429, 500, 502, 503, 504].includes(response?.status_code)) continue
    if (
      response?.status_code === 200 &&
      response.body?.status === 'incomplete' &&
      response.body.model === model &&
      response.body.incomplete_details?.reason === 'max_output_tokens'
    )
      continue
    try {
      Object.assign(output, parseOutput(line, [task], model))
    } catch (error) {
      // The outer line and provider identity were already verified. Invalid
      // structured JSON leaves this row without an assignable field index.
      if (!(error instanceof SyntaxError)) throw error
    }
  }
  if (pending.size)
    throw new Error('Missing delta result without explicit failure.')
  return output
}

// Per-field indexes are stable across collection runs, including compact retries.
export function selectDelta(tasks, keep) {
  return tasks
    .map((t) => ({ ...t, fields: t.fields.filter((f) => keep(t.id, f.id)) }))
    .filter(requiresInference)
}
function project(tasks, values) {
  return Object.fromEntries(
    tasks.map((t) => [
      t.id,
      { values: t.fields.map((f) => values[t.id].values[f.id]) },
    ]),
  )
}
export function applyDelta(tasks, output, values) {
  for (const t of tasks) {
    const row = output[t.id]?.values
    if (!Array.isArray(row) || row.length !== t.fields.length) continue
    t.fields.forEach((f, i) => {
      try {
        validateDeltaValue(f, row[i])
      } catch {
        return
      }
      values[t.id].values[f.id] = row[i]
    })
  }
}

export async function collectDelta({
  api,
  store,
  key,
  current,
  plan,
  tasks,
  retry,
  dispatchPhase,
  phaseOutput,
}) {
  const active = tasks.filter(requiresInference)
  const values = Object.fromEntries(active.map((t) => [t.id, { values: [] }]))
  const pending = (phase, subset) => {
    if (current.state.phases[phase]) return false
    if (subset.length > 20)
      throw new Error('Retry exceeds the limit of 20 requests.')
    if (retry === key) return false
    console.warn(
      '::warning::Manual review required for ' +
        phase +
        '. Failed delta fields: ' +
        subset.reduce((n, t) => n + t.fields.length, 0) +
        '; manual retry key: ' +
        key,
    )
    return true
  }
  async function run(phase, subset, review = false) {
    if (!subset.length) return {}
    const input = batchRequests(
      plan,
      subset,
      review ? project(subset, values) : undefined,
    )
    const saved = current.state.phases[phase]
    if (saved && saved.inputHash !== hashSourceText(input))
      throw new Error('Delta retry input mismatch.')
    current = await dispatchPhase({ api, store, key, current, phase, input })
    const op = current?.state.phases[phase]
    if (!op?.id) return null
    return phaseOutput(api, key, phase, op, subset, plan.route, true)
  }
  for (const suffix of ['', '-retry']) {
    const subset = selectDelta(
      active,
      (id, i) => values[id].values[i] === undefined,
    )
    if (!subset.length) break
    if (suffix && pending('translation-retry', subset)) return null
    const output = await run('translation' + suffix, subset)
    if (!output) return null
    applyDelta(subset, output, values)
    const valid = selectDelta(
      subset,
      (id, i) => values[id].values[i] !== undefined,
    )
    const reviews = await run('review' + suffix, valid, true)
    if (!reviews) return null
    for (const t of valid) {
      let verdicts = reviews[t.id]?.verdicts
      if (!Array.isArray(verdicts) || verdicts.length !== t.fields.length)
        delete reviews[t.id]
    }
    const missing = valid.filter((t) => !reviews[t.id])
    if (missing.length) {
      const phase = 'review-api-retry' + suffix
      if (pending(phase, missing)) return null
      const result = await run(phase, missing, true)
      if (!result) return null
      Object.assign(reviews, result)
    }
    for (const t of valid) {
      const row = reviews[t.id]?.verdicts
      if (
        !Array.isArray(row) ||
        row.length !== t.fields.length ||
        row.some((v) => !['pass', 'reject'].includes(v))
      )
        throw new Error('Delta review unavailable after retry.')
      t.fields.forEach((f, i) => {
        if (row[i] === 'reject') delete values[t.id].values[f.id]
      })
    }
  }
  if (
    active.some((t) =>
      t.fields.some((f) => values[t.id].values[f.id] === undefined),
    )
  )
    throw new Error('Delta still invalid after one retry.')
  return { current, output: values }
}
