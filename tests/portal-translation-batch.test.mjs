import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { buildTranslatedStory } from '../scripts/portal-batch-content.mjs'
import {
  fillFixedTranslation,
  planFixedTranslation,
  mergeFixedTranslation,
  writeFixedTranslations,
} from '../scripts/portal-batch-fixed.mjs'
import {
  batchRequests,
  fixedHash,
  loadFixedTranslations,
  loadRoute,
  parseBatchReceipt,
  parseOutput,
  signBatchReceipt,
} from '../scripts/portal-batch-plan.mjs'
import { dispatchPhase } from '../scripts/openai-translation-batch.mjs'

const secret = 'fixture-only-00000000000000000000000000000000'
const read = (file) => readFileSync(file, 'utf8')

test('固定ページの追加・削除・並び替えで既存の未変更訳を保つ', async () => {
  const path = 'src/content/site/announcements.json'
  const before = JSON.stringify({
    items: [{ id: 'a', title: '旧題', text: '本文', linkLabel: '詳細' }],
  })
  const after = JSON.stringify({
    items: [
      { id: 'b', title: '新題', text: '新規本文', linkLabel: '詳細' },
      { id: 'a', title: '旧題', text: '本文', linkLabel: '詳細' },
    ],
  })
  const translated = {
    announcements: {
      a: { title: 'Old title', text: 'Prior body', linkLabel: 'More' },
    },
  }
  const additions = planFixedTranslation(path, before, after, translated)
  const fixed = structuredClone(translated)
  assert.deepEqual(
    additions.fields.map(({ path }) => path),
    [
      ['announcements', 'b', 'title'],
      ['announcements', 'b', 'text'],
      ['announcements', 'b', 'linkLabel'],
    ],
  )
  mergeFixedTranslation(
    fixed,
    additions,
    fillFixedTranslation(additions, ['New title', 'New copy', 'Details']),
  )
  assert.deepEqual(fixed.announcements.a, translated.announcements.a)
  const removal = planFixedTranslation(
    path,
    after,
    JSON.stringify({ items: [] }),
    fixed,
  )
  mergeFixedTranslation(fixed, removal, fillFixedTranslation(removal, []))
  assert.deepEqual(fixed.announcements, {})
  const current = read('src/i18n/translations.ts')
  const sourceHash = fixedHash(
    execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  )
  const output = await writeFixedTranslations(
    current,
    new Map([['en', { announcements: fixed.announcements }]]),
    sourceHash,
  )
  assert.deepEqual(
    (await loadFixedTranslations(output)).en.ui,
    (await loadFixedTranslations(current)).en.ui,
  )
})

test('Storyリンクはロケール化し、HTML属性・リンク先・コードは保護する', () => {
  const source =
    '---\ntitle: 原文\ndescription: 説明\ntags:\n  - 案内\n---\n\n[案内](/stories/) <span class="notice">文章</span>\n'
  const translation = {
    title: 'Title',
    description: 'Description',
    tags: ['Guide'],
    body: '\n[Guide](/stories/) <span class="notice">Copy</span>\n',
  }
  const result = buildTranslatedStory(source, translation, 'sample', 'en')
  assert.match(result, /\[Guide\]\(\/en\/stories\/\)/u)
  assert.match(result, /translationOf: sample/u)
  assert.throws(
    () =>
      buildTranslatedStory(
        source,
        {
          ...translation,
          body: translation.body.replace(
            'class="notice"',
            'onclick="alert(1)"',
          ),
        },
        'sample',
        'en',
      ),
    /protected/,
  )
  assert.throws(
    () =>
      buildTranslatedStory(
        source,
        {
          ...translation,
          body: translation.body.replace('/stories/', '//elsewhere/'),
        },
        'sample',
        'en',
      ),
    /link or image/,
  )
})

test('Sol mediumの翻訳と校閲は別のResponses Batchで、未変更は投入しない', () => {
  const route = loadRoute()
  const plan = { route }
  const tasks = [
    { id: '0', locale: 'en', fields: [{ source: '対象' }] },
    { id: '1', locale: 'en', fields: [] },
  ]
  const request = JSON.parse(batchRequests(plan, tasks))
  assert.equal(request.url, '/v1/responses')
  assert.equal(request.body.model, 'gpt-6.2-sol')
  assert.equal(request.body.reasoning.effort, 'medium')
  assert.deepEqual(request.body.text.format.schema.required, ['values'])
  assert.deepEqual(
    JSON.parse(batchRequests(plan, tasks, { 0: { values: ['Target'] } })).body
      .text.format.schema.required,
    ['verdict'],
  )
})

test('期限切れなどの部分結果は既知custom_idだけを復元し、通常回収では欠落を拒む', () => {
  const model = loadRoute().model
  const tasks = [
    { id: '0', fields: [{}] },
    { id: '1', fields: [{}] },
  ]
  const raw = JSON.stringify({
    custom_id: '0',
    response: {
      status_code: 200,
      body: {
        status: 'completed',
        model,
        output: [
          {
            type: 'message',
            content: [{ type: 'output_text', text: '{"values":["Done"]}' }],
          },
        ],
      },
    },
  })
  assert.deepEqual(parseOutput(raw, tasks, model, { partial: true })['0'], {
    values: ['Done'],
  })
  assert.throws(
    () =>
      parseOutput(raw.replace(model, model + '-other'), tasks, model, {
        partial: true,
      }),
    /failed validation/,
  )
  assert.equal(
    parseOutput(raw.replace(model, model + '-2026-11-25'), tasks, model, {
      partial: true,
    })['0'].values[0],
    'Done',
  )
  assert.throws(() => parseOutput(raw, tasks, model), /missing/)
  assert.throws(
    () => parseOutput(raw + '\n' + raw, tasks, model, { partial: true }),
    /repeated/,
  )
})

test('並行受付では同じ入力ファイルもBatchも一度だけ送る', async () => {
  let current = { sha: 'initial', state: { phases: {} } }
  let uploads = 0
  let batches = 0
  const api = {
    async openai(path) {
      if (path === '/files') {
        uploads += 1
        return Response.json({ id: 'file-one' })
      }
      if (path === '/batches') {
        batches += 1
        return Response.json({ id: 'batch_one' })
      }
      throw new Error('Unexpected call: ' + path)
    },
  }
  const store = {
    async write(_key, state, sha) {
      if (sha !== current.sha) return null
      current = { sha: sha + '-next', state }
      return current
    },
  }
  const original = current
  const dispatch = () =>
    dispatchPhase({
      current: original,
      api,
      store,
      key: 'a'.repeat(64),
      phase: 'translation',
      input: 'sample',
    })
  await Promise.all([dispatch(), dispatch()])
  assert.equal(uploads, 1)
  assert.equal(batches, 1)
  assert.equal(current.state.phases.translation.id, 'batch_one')
})
test('作成応答の喪失から同じBatchを回収し、課金POSTを再発行しない', async () => {
  let current = { sha: 'initial', state: { phases: {} } }
  let calls = 0
  const key = 'a'.repeat(64)
  const store = {
    async write(_key, state, sha) {
      assert.equal(sha, current.sha)
      current = { sha: sha + '-next', state }
      return current
    },
  }
  const api = {
    async openai(path, options) {
      if (path === '/files') return Response.json({ id: 'file-one' })
      if (path === '/batches') {
        calls += 1
        assert.equal(options.body.input_file_id, 'file-one')
        throw new Error('lost response')
      }
      return Response.json({
        data: [
          {
            id: 'batch_one',
            input_file_id: 'file-one',
            metadata: { portal_plan: key, portal_phase: 'translation' },
          },
        ],
        has_more: false,
      })
    },
  }
  const invoke = () =>
    dispatchPhase({
      api,
      store,
      key,
      current,
      phase: 'translation',
      input: 'fixture',
    })
  await assert.rejects(invoke, /lost response/)
  assert.equal((await invoke()).state.phases.translation.id, 'batch_one')
  assert.equal(calls, 1)
})

test('PR本文は署名と実ファイルhashを対応づけ、編集を検出する', () => {
  const receipt = { files: [['src/i18n/translations.ts', '0'.repeat(64)]] }
  const marker = signBatchReceipt(receipt, secret)
  assert.deepEqual(parseBatchReceipt(marker, secret), receipt)
  assert.throws(
    () =>
      parseBatchReceipt(
        marker.replace(
          /\.([A-Za-z0-9_-])/u,
          (_, first) => '.' + (first === 'A' ? 'B' : 'A'),
        ),
        secret,
      ),
    /signature/,
  )
})
import { createTranslationClients } from '../scripts/openai-translation-batch.mjs'
import { hashSourceText } from '../scripts/translation-source-contract.mjs'
test('公開ログにはAPI本文や識別子を出さず障害の種類だけを残す', async () => {
  const api = createTranslationClients(
    {
      GITHUB_REPOSITORY: 'test/site',
      GITHUB_TOKEN: 'mock',
      OPENAI_TRANSLATION_API_KEY: 'mock',
    },
    async () =>
      Response.json(
        {
          error: {
            code: 'billing_hard_limit_reached',
            message: 'private user text',
          },
        },
        { status: 400 },
      ),
  )
  await assert.rejects(api.openai('/batches', { method: 'POST' }), {
    message: 'Batch API request failed (POST 400, billing-or-quota).',
  })
})
test('400確認後のみ同一ファイルを一度再利用し、結果不明時は再送しない', async () => {
  const key = 'b'.repeat(64)
  const input = 'approved'
  let current = {
    sha: '1',
    state: {
      phases: {
        translation: { inputHash: hashSourceText(input), fileId: 'file-test' },
      },
    },
  }
  let posts = 0
  let file = 'wrong'
  const store = {
    async write(k, state, sha) {
      assert.equal(k, key)
      if (sha !== current.sha) return null
      return (current = { sha: '2', state })
    },
  }
  const api = {
    async openai(path, options) {
      if (path.startsWith('/batches?'))
        return Response.json({ data: [], has_more: false })
      if (path === '/files/file-test/content') return new Response(file)
      assert.equal(path, '/batches')
      assert.equal(options.body.input_file_id, 'file-test')
      posts++
      throw new Error('lost')
    },
  }
  const invoke = (approved) =>
    dispatchPhase({
      api,
      store,
      key,
      current,
      phase: 'translation',
      input,
      confirmedRejection: approved,
    })
  assert.equal(await invoke(false), null)
  await assert.rejects(invoke(true), /differs/)
  assert.equal(posts, 0)
  file = input
  await assert.rejects(invoke(true), /lost/)
  assert.equal(await invoke(true), null)
  assert.equal(posts, 1)
})
import { assertBatchBudget } from '../scripts/portal-batch-plan.mjs'
import {
  storyGroups,
  storyNeedsTranslation,
} from '../scripts/openai-translation-batch.mjs'

test('記事は1本ごとに分け、固定データはまとめ、全体の費用上限を維持', () => {
  assert.deepEqual(storyGroups(['a', 'b'], ['c', 'd']), [
    ['a'],
    ['b'],
    ['c', 'd'],
  ])
  assert.deepEqual(storyGroups([], []), [])
  assert.throws(
    () => assertBatchBudget(Array(50).fill({ body: 'a'.repeat(35000) })),
    /USD 3/,
  )
  assert.throws(
    () => assertBatchBudget(Array(81).fill({ body: 'a' })),
    /request budget/,
  )
})
test('長文8言語で上限を超えたときだけ旧日本語を省き、既訳と新しい本文は残す', () => {
  const plan = { route: loadRoute() }
  const source =
    '---\ntitle: Title\ndescription: Intro\ntags: [A]\n---\nnew text'
  const tasks = Array.from({ length: 8 }, (_, i) => ({
    id: String(i),
    locale: 'en',
    source,
    previous: { body: 'a'.repeat(49000) },
    translation: 'b'.repeat(2000),
  }))
  const input = batchRequests(plan, tasks)
  assert.ok(Buffer.byteLength(input) <= 400000)
  const data = JSON.parse(JSON.parse(input.split('\n')[0]).body.input)
  assert.equal(data.source.body.trim(), 'new text')
  assert.equal(data.existingTranslation, tasks[0].translation)
  assert.ok(!Object.hasOwn(data, 'previousSource'))
  assert.ok(batchRequests(plan, tasks.slice(0, 1)).includes('previousSource'))
  assert.throws(
    () =>
      batchRequests(
        plan,
        tasks.map((t) => ({ ...t, translation: 'b'.repeat(55000) })),
      ),
    /byte budget/,
  )
})
test('8言語すべてが同じ日本語原本に追従済みの場合だけ再依頼を省く', () => {
  const path = 'src/content/stories/a.md'
  const source = 'original'
  const valid =
    '---\nsourceHash: sha256:' + hashSourceText(source) + '\n---\ntranslation'
  const read = (_, f) => (f === path ? source : valid)
  assert.equal(storyNeedsTranslation(path, 'HEAD', read), false)
  for (const mismatch of [null, '---\ntitle: old\n---\n' + valid])
    assert.equal(
      storyNeedsTranslation(path, 'HEAD', (ref, f) =>
        f.includes('/en/') ? mismatch : read(ref, f),
      ),
      true,
    )
})
