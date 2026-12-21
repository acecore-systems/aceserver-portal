import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createTranslationClients,
  dispatchPhase,
} from '../scripts/openai-translation-batch.mjs'
import {
  collectMeta,
  loadMetaRoute,
} from '../scripts/portal-meta-background.mjs'
import { batchRequests } from '../scripts/portal-batch-plan.mjs'
import { collectDelta } from '../scripts/portal-delta-retry.mjs'

const plan = { route: loadMetaRoute(), deltaVersion: 1 }
const tasks = ['0', '1'].map((id) => ({
  id,
  locale: 'en',
  fields: [{ source: '変更', id: 0 }],
}))
function fixture(mode) {
  let current = { sha: '0', state: { plan, phases: {} } }
  const store = {
    write: async (key, state, sha) => {
      if (sha !== current.sha) return null
      current = { state, sha: String(+sha + 1) }
      return current
    },
  }
  const requests = []
  const api = createTranslationClients(
    {
      GITHUB_REPOSITORY: 'owner/repo',
      GITHUB_TOKEN: 'fixture',
      META_TRANSLATION_API_KEY: 'fixture-meta',
    },
    async (url, options) => {
      assert.equal(options.headers.Authorization, 'Bearer fixture-meta')
      assert.equal(options.redirect, 'error')
      if (options.method === 'POST') {
        assert.equal(url, 'https://api.meta.ai/v1/responses')
        const body = JSON.parse(options.body)
        assert.equal(body.model, 'muse-ember-1.1')
        assert.equal(body.reasoning.effort, 'max')
        assert.equal(body.max_output_tokens, 32768)
        assert.equal(body.background, true)
        assert.equal(body.store, true)
        assert.equal(body.service_tier, undefined)
        assert.equal(
          current.state.phases[body.metadata.portal_phase].entries[
            body.metadata.portal_row
          ].state,
          'dispatching',
        )
        requests.push(body)
        if (mode === 'lost') throw new Error('lost')
        if (mode === '429' && requests.length === 1)
          return new Response(null, { status: 429 })
        return Response.json({
          id: 'resp_' + requests.length,
          background: true,
          status: 'queued',
        })
      }
      assert.match(url, /^https:\/\/api\.meta\.ai\/v1\/responses\/resp_\d+$/u)
      const id = url.split('/').at(-1)
      const { model, metadata } = requests[Number(id.slice(5)) - 1]
      const result =
        metadata.portal_phase === 'review'
          ? { verdicts: ['pass'] }
          : { values: ['Change'] }
      return Response.json({
        id,
        model,
        metadata: mode === 'mismatch' ? {} : metadata,
        status: 'completed',
        output: [
          {
            type: 'message',
            content: [{ type: 'output_text', text: JSON.stringify(result) }],
          },
        ],
      })
    },
  )
  const args = () => ({
    current,
    api,
    store,
    key: 'a'.repeat(64),
    phase: 'translation',
    input: batchRequests(plan, tasks),
  })
  return { args, requests }
}
test('新規受付・校閲は個別のMeta背景処理で、再回収は同じ応答IDを使用', async () => {
  const { args, requests } = fixture()
  const run = () =>
    collectDelta({
      ...args(),
      tasks,
      plan,
      dispatchPhase,
      phaseOutput: collectMeta,
    })
  assert.deepEqual((await run()).output[1].values, ['Change'])
  assert.deepEqual((await run()).output[0].values, ['Change'])
  assert.equal(requests.length, 4)
  assert.deepEqual(
    requests.map((x) => x.metadata.portal_phase),
    ['translation', 'translation', 'review', 'review'],
  )
})
test('未確定の送信は再送せず、旧プロバイダーだけの資格情報では受付を拒否', async () => {
  const { args, requests } = fixture('lost')
  await assert.rejects(
    dispatchPhase({ ...args(), api: { openai: () => assert.fail() } }),
    /credentials/,
  )
  await assert.rejects(dispatchPhase(args()), /lost/)
  await assert.rejects(dispatchPhase(args()), /Unconfirmed/)
  assert.equal(requests.length, 1)
})
test('429の行は再送せず未送信行だけ再開し、メタデータの不一致を拒否', async () => {
  const { args, requests } = fixture('429')
  assert.equal(await dispatchPhase(args()), null)
  await dispatchPhase(args())
  const { api, key, current } = args()
  const result = await collectMeta(
    api,
    key,
    'translation',
    current.state.phases.translation,
    tasks,
  )
  assert.deepEqual(Object.keys(result), ['1'])
  assert.equal(requests.length, 2)
  const other = fixture('mismatch')
  await assert.rejects(
    collectDelta({
      ...other.args(),
      tasks,
      plan,
      dispatchPhase,
      phaseOutput: collectMeta,
    }),
    /identity/,
  )
})

test('競合した回収は送信意図を確保した一方だけがPOSTする', async () => {
  const { args, requests } = fixture()
  const a = args()
  const results = await Promise.all([dispatchPhase(a), dispatchPhase(a)])
  assert.equal(results.filter(Boolean).length, 1)
  assert.equal(requests.length, 2)
})

test('旧lowの回収・再開では入力と出力枠を変えない', () => {
  const old = { ...plan, route: { ...plan.route, effort: 'low' } }
  const request = JSON.parse(batchRequests(old, tasks.slice(0, 1)))
  assert.equal(request.body.reasoning.effort, 'low')
  assert.equal(request.body.max_output_tokens, 6000)
})
