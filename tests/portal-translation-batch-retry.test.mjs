import assert from 'node:assert/strict'
import test from 'node:test'
import { completePhase } from '../scripts/openai-translation-batch.mjs'
import { batchRequests, loadRoute } from '../scripts/portal-batch-plan.mjs'

test('期限切れBatchは実行済み行を保持し、確認済み未実行custom_idだけ明示再試行する', async () => {
  const key = 'a'.repeat(64)
  const route = loadRoute()
  const tasks = ['0', '1'].map((id) => ({
    id,
    locale: 'en',
    fields: [{ source: id }],
  }))
  const input = batchRequests({ route }, tasks)
  const row = (id) =>
    JSON.stringify({
      custom_id: id,
      response: {
        status_code: 200,
        body: {
          status: 'completed',
          model: route.model,
          output: [
            {
              type: 'message',
              content: [
                { type: 'output_text', text: JSON.stringify({ values: [id] }) },
              ],
            },
          ],
        },
      },
    })
  let current = {
    sha: 'old',
    state: {
      phases: {
        translation: { id: 'batch_old', fileId: 'file-old' },
      },
    },
  }
  const store = {
    async write(_key, state, sha) {
      assert.equal(sha, current.sha)
      current = { sha: sha + '-next', state }
      return current
    },
  }
  let sent = 0
  const record = (id, fileId, phase, details) =>
    Response.json({
      id,
      input_file_id: fileId,
      endpoint: '/v1/responses',
      metadata: { portal_plan: key, portal_phase: phase },
      ...details,
    })
  const api = {
    async openai(path, options) {
      if (path === '/batches/batch_old')
        return record('batch_old', 'file-old', 'translation', {
          status: 'expired',
          output_file_id: 'file-done',
          error_file_id: 'file-expired',
        })
      if (path === '/files/file-done/content') return new Response(row('0'))
      if (path === '/files/file-expired/content')
        return new Response(
          JSON.stringify({ custom_id: '1', error: { code: 'batch_expired' } }),
        )
      if (path === '/files') {
        const contents = await options.body.get('file').text()
        assert.deepEqual(
          contents
            .trim()
            .split('\n')
            .map((line) => JSON.parse(line).custom_id),
          ['1'],
        )
        return Response.json({ id: 'file-retry' })
      }
      if (path === '/batches') {
        sent += 1
        assert.equal(options.body.metadata.portal_phase, 'translation-retry')
        return Response.json({ id: 'batch_retry' })
      }
      if (path === '/batches/batch_retry')
        return record('batch_retry', 'file-retry', 'translation-retry', {
          status: 'completed',
          output_file_id: 'file-retry-output',
        })
      if (path === '/files/file-retry-output/content')
        return new Response(row('1'))
      throw new Error('Unexpected API call: ' + path)
    },
  }
  const invoke = (retry) =>
    completePhase({
      api,
      store,
      key,
      phase: 'translation',
      current,
      input,
      tasks,
      route,
      retry,
    })
  assert.equal(await invoke(null), null)
  assert.equal(sent, 0)
  const result = await invoke(key)
  assert.deepEqual(result.output, {
    0: { values: ['0'] },
    1: { values: ['1'] },
  })
  assert.deepEqual((await invoke(null)).output, result.output)
  assert.equal(sent, 1)
})
