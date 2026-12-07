import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runMergeAutomation } from '../scripts/merge-translation-pr.mjs'
import {
  BATCH_BRANCH,
  BATCH_TITLE,
  signBatchReceipt,
} from '../scripts/portal-batch-plan.mjs'
import {
  createTranslationSourceContract,
  formatTranslationSourceMarker,
  hashSourceText,
} from '../scripts/translation-source-contract.mjs'

const repo = {
  owner: 'acecore-systems',
  repo: 'aceserver-portal',
  repository: 'acecore-systems/aceserver-portal',
}
const secret = 'fixture-only-00000000000000000000000000000000'
const main = execFileSync('git', ['rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim()
const head = 'a'.repeat(40)
const key = 'b'.repeat(64)
const file = 'src/i18n/translations.ts'
const changed = 'fixture text\n'
const contract = createTranslationSourceContract({
  repository: repo.repository,
  sourceCommit: main,
  changedFiles: ['src/content/pages/top.json'],
  readSourceFile: (path) => readFileSync(path, 'utf8'),
})
const marker = formatTranslationSourceMarker(contract, { secret })

async function execute({
  mode = '100644',
  status = 'modified',
  previousFilename,
  actor = 'portal-translations[bot]',
  contents = changed,
} = {}) {
  const rootHead = '2'.repeat(40)
  const rootMain = '3'.repeat(40)
  const srcHead = '4'.repeat(40)
  const srcMain = '5'.repeat(40)
  const i18nHead = '6'.repeat(40)
  const i18nMain = '7'.repeat(40)
  const directory = (path, sha) => ({ path, sha, type: 'tree', mode: '040000' })
  const sign = signBatchReceipt(
    {
      repository: repo.repository,
      source: main,
      key,
      head,
      files: [[file, hashSourceText(changed)]],
    },
    secret,
  )
  const take = (url) => url.slice(('/repos/' + repo.repository).length)
  const calls = []
  const readClient = {
    async request(url) {
      const path = take(url)
      if (path === '/pulls/42')
        return {
          number: 42,
          state: 'open',
          base: { ref: 'main' },
          title: BATCH_TITLE,
          head: {
            ref: BATCH_BRANCH + key,
            sha: head,
            repo: { full_name: repo.repository },
          },
          body: ['translation-source-sha:' + main, marker, sign].join('\n'),
          user: { login: actor },
          draft: true,
          mergeable_state: 'clean',
          node_id: 'PR_node',
        }
      if (path === '/git/ref/heads/main') return { object: { sha: main } }
      if (path.startsWith('/pulls/42/files?'))
        return [
          {
            filename: file,
            status,
            ...(previousFilename
              ? { previous_filename: previousFilename }
              : {}),
          },
        ]
      if (path === '/git/commits/' + main) return { tree: { sha: rootMain } }
      if (path === '/git/commits/' + head) return { tree: { sha: rootHead } }
      if (path === '/git/trees/' + rootMain)
        return { tree: [directory('src', srcMain)] }
      if (path === '/git/trees/' + rootHead)
        return { tree: [directory('src', srcHead)] }
      if (path === '/git/trees/' + srcMain)
        return { tree: [directory('i18n', i18nMain)] }
      if (path === '/git/trees/' + srcHead)
        return { tree: [directory('i18n', i18nHead)] }
      if (path === '/git/trees/' + i18nMain)
        return {
          tree: [{ path: 'translations.ts', type: 'blob', mode: '100644' }],
        }
      if (path === '/git/trees/' + i18nHead)
        return { tree: [{ path: 'translations.ts', type: 'blob', mode }] }
      if (path === '/contents/' + file + '?ref=' + head)
        return {
          encoding: 'base64',
          content: Buffer.from(contents).toString('base64'),
        }
      if (path.startsWith('/commits/' + head + '/check-runs?'))
        return {
          check_runs: [
            {
              name: 'Build and Format',
              status: 'completed',
              conclusion: 'success',
              app: { slug: 'github-actions' },
            },
          ],
        }
      throw new Error('Unexpected read: ' + path)
    },
  }
  const writeClient = {
    async graphql() {
      calls.push('ready')
      return {
        markPullRequestReadyForReview: {
          pullRequest: { number: 42, isDraft: false },
        },
      }
    },
    async request(url, request) {
      assert.equal(take(url), '/pulls/42/merge')
      assert.equal(request.body.sha, head)
      assert.equal(request.body.merge_method, 'squash')
      calls.push('merge')
      return { sha: '8'.repeat(40), merged: true }
    },
  }
  return {
    calls,
    result: runMergeAutomation(['--pr=42'], {
      repository: repo,
      readClient,
      writeClient,
      logger: { log() {}, warn() {} },
      environment: {
        TRANSLATION_BOT_APP_SLUG: 'portal-translations',
        PORTAL_TRANSLATION_CONTRACT_SECRET: secret,
      },
    }),
  }
}

test('Batch Appの通常ファイルを署名とCIに照合してhead固定でマージする', async () => {
  const { calls, result } = await execute()
  await result
  assert.deepEqual(calls, ['ready', 'merge'])
})

test('Batch PRは偽App・rename・copy・symlink・改ざんを除外する', async () => {
  const impostor = await execute({ actor: 'someone[bot]' })
  await impostor.result
  assert.deepEqual(impostor.calls, [])
  for (const values of [
    { status: 'renamed', previousFilename: 'README.md' },
    { status: 'copied' },
    { mode: '120000' },
    { mode: '100755' },
    { contents: 'modified\n' },
    { contents: 'fixture text\r\n' },
  ]) {
    const { calls, result } = await execute(values)
    await assert.rejects(result, /outside its exact source contract/)
    assert.deepEqual(calls, [])
  }
})
