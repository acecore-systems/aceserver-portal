import assert from 'node:assert/strict'
import test from 'node:test'
import { hashSourceText } from '../scripts/translation-source-contract.mjs'
import { planStoryDelta } from '../scripts/portal-delta.mjs'
import { batchRequests, loadRoute } from '../scripts/portal-batch-plan.mjs'
import { collectDelta, deltaRows } from '../scripts/portal-delta-retry.mjs'
import { buildTranslatedStory } from '../scripts/portal-batch-content.mjs'

const plan = { deltaVersion: 1, route: loadRoute() }
const ja =
  '---\ntitle: 元\ndescription: 概要\ntags: [話]\n---\n\n前\n\n[残す](/stories/a/)\n\n削除\n'
const en =
  '---\ntitle: Old\ndescription: Brief\ntags: [Story]\ntranslationOf: a\nsourceHash: sha256:' +
  hashSourceText(ja) +
  '\n---\n\nBefore\n\n[Keep](/en/stories/a/)\n\nRemove\n'
test('元のタイトルと削除段落・既訳は送らずに局所的な変更を再構築', () => {
  const next = ja.replace('前', '後\n\n追記').replace('削除\n', '')
  const delta = planStoryDelta(next, ja, en, 'a', 'en')
  assert.deepEqual(
    delta.fields.map((f) => f.source),
    ['後', '追記'],
  )
  const row = batchRequests(plan, [
    { id: '1', locale: 'en', fields: delta.fields },
  ])
  assert.doesNotMatch(JSON.parse(row).body.input, /概要|Keep|Before|削除|残す/)
  const result = buildTranslatedStory(
    next,
    delta.fill(['After', 'Added']),
    'a',
    'en',
  )
  assert.match(result, /After\n\nAdded\n\n\[Keep\]\(\/en\/stories\/a\/\)/)
  assert.doesNotMatch(result, /Remove/)
  assert.ok(result.includes(hashSourceText(next)))
  assert.throws(() => planStoryDelta(next, next, en, 'a', 'en'), /baseline/)
  assert.equal(
    planStoryDelta(ja.replace('削除', ''), ja, en, 'a', 'en').fields.length,
    0,
  )
})
test('期限切れやサーバーエラーの確定行だけを再試行対象にする', () => {
  const tasks = [{ id: '0', fields: [{ source: 'a' }] }]
  const row = JSON.stringify({
    custom_id: '0',
    error: { code: 'server_error' },
  })
  assert.deepEqual(Object.keys(deltaRows(row, tasks, 'model')), [])
  assert.throws(() => deltaRows('', tasks, 'model'), /Missing/)
  assert.throws(() => deltaRows(row + '\n' + row, tasks, 'model'), /duplicate/)
  assert.throws(() =>
    deltaRows(row.replace('server_error', 'unknown'), tasks, 'model'),
  )
})
test('検証とレビューで失敗したフィールドだけ再翻訳し、成功した訳は初回のまま保持', async () => {
  const tasks = [
    {
      id: '0',
      locale: 'de',
      fields: ['a', 'b', 'c'].map((source, id) => ({ id, source })),
    },
  ]
  const sent = {}
  const responses = {
    translation: { values: ['A', '', 'C'] },
    review: { verdicts: ['pass', 'reject'] },
    'translation-retry': { values: ['B', 'CC'] },
    'review-retry': { verdicts: ['pass', 'pass'] },
  }
  const args = {
    plan,
    key: 'k',
    current: { state: { phases: {} } },
    tasks,
    dispatchPhase: async ({ phase, input }) => {
      sent[phase] = JSON.parse(JSON.parse(input).body.input)
      return { state: { phases: { [phase]: { id: phase } } } }
    },
    phaseOutput: async (api, key, phase) => ({ 0: responses[phase] }),
  }
  assert.equal(await collectDelta(args), null)
  assert.equal(sent['translation-retry'], undefined)
  const { output } = await collectDelta({ ...args, retry: 'k' })
  assert.deepEqual(output[0].values, ['A', 'B', 'CC'])
  assert.deepEqual(sent.review.translation.values, ['A', 'C'])
  assert.deepEqual(
    sent['translation-retry'].source.map((f) => f.source),
    ['b', 'c'],
  )
  assert.deepEqual(sent['review-retry'].translation.values, ['B', 'CC'])
  responses.review = undefined
  responses['review-api-retry'] = { verdicts: ['pass', 'reject'] }
  await collectDelta({ ...args, retry: 'k' })
  assert.deepEqual(sent['review-api-retry'].translation.values, ['A', 'C'])
  assert.deepEqual(
    sent['translation-retry'].source.map((f) => f.source),
    ['b', 'c'],
  )
})
