import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import test from 'node:test'
import { check, resolveConfig } from 'prettier'
import * as pipeline from '../scripts/openai-translation-batch.mjs'
import {
  buildTranslatedStory,
  storyParts,
} from '../scripts/portal-batch-content.mjs'
import { planStoryDelta } from '../scripts/portal-delta.mjs'
import { hashPublishedFile } from '../scripts/portal-batch-plan.mjs'
import {
  hashSourceText,
  TRANSLATED_LOCALES,
} from '../scripts/translation-source-contract.mjs'

const sourcePath = 'src/content/stories/example.md'
const input = JSON.stringify({ body: { model: 'muse-ember-1.1' } }) + '\n'

test('準備または送信で止まった記事があっても正常な次の記事を1回だけ受け付ける', async () => {
  const sent = []
  const warnings = []
  const groups = pipeline.storyGroups(['a', 'b', 'c'], ['fixed'])
  await assert.rejects(
    pipeline.submitGroups(
      groups,
      async ([id]) => {
        if (id === 'a') throw new Error('fixture provider payload')
        return { key: id, input }
      },
      async ({ key }) => {
        sent.push(key)
        if (key === 'b') throw new Error('ambiguous receipt')
      },
      (msg) => warnings.push(msg),
    ),
    /2 .*review/u,
  )
  assert.deepEqual(sent, ['b', 'c', 'fixed'])
  assert.equal(warnings.length, 2)
  assert.match(warnings[0], /prepare/u)
  assert.match(warnings[1], /dispatch/u)
  assert.doesNotMatch(warnings.join(' '), /payload|ambiguous receipt/u)
})

test('記事を分離しても全件の予算と件数を送信前に検証する', async () => {
  for (const data of [
    input.repeat(41),
    (JSON.stringify({ body: { sample: 'a'.repeat(35000) } }) + '\n').repeat(25),
  ]) {
    let posts = 0
    await assert.rejects(
      pipeline.submitGroups(
        [['a'], ['b']],
        async () => ({ input: data }),
        async () => posts++,
      ),
      /budget/u,
    )
    assert.equal(posts, 0)
  }
  let writes = 0
  await pipeline.submitGroups(
    [['current']],
    async () => undefined,
    async () => writes++,
  )
  assert.equal(writes, 0)
})

test('引用符付きsourceHashは原文の版で検証し、本文や重複キーを根拠にしない', () => {
  const marker = 'sha256:' + hashSourceText('original')
  const task = (content) =>
    pipeline.storyNeedsTranslation(sourcePath, 'main', (_, path) =>
      path === sourcePath ? 'original' : content,
    )
  assert.equal(
    task("---\nsourceHash: '" + marker + "'\n---\ntranslation"),
    false,
  )
  assert.equal(task('---\ntitle: English\n---\nsourceHash: ' + marker), true)
  assert.equal(
    task(
      '---\nsourceHash: ' + marker + '\nsourceHash: stale\n---\ntranslation',
    ),
    true,
  )
})

test('署名前に訳文を整形し、再開時も同じ内容を再構成する。旧署名と削除は維持', async () => {
  const target = 'src/content/stories/en/example.md'
  const md =
    '---\ntitle: "Check: format"\ndate: 2026-12-31T11:30:00+09:00\n---\n\n[Example](/en/example/)\n'
  const files = new Map([
    [target, md],
    ['src/content/stories/fr/example.md', null],
  ])
  const out = await pipeline.prepareStoryFiles(files)
  assert.equal(out.get('src/content/stories/fr/example.md'), null)
  assert.notEqual(out.get(target), md)
  assert.deepEqual(storyParts(out.get(target)), storyParts(md))
  const previous = {
    parent: 'a'.repeat(40),
    hashes: [[target, hashPublishedFile(md)]],
  }
  assert.deepEqual(await pipeline.prepareStoryFiles(files, previous), files)
  const resumed = await pipeline.prepareStoryFiles(files, {
    ...previous,
    storyFormat: 1,
  })
  assert.deepEqual(resumed, out)
  assert.equal(
    hashPublishedFile(resumed.get(target)),
    hashPublishedFile(out.get(target)),
  )
  await assert.rejects(
    pipeline.prepareStoryFiles(files, { storyFormat: 2 }),
    /format/u,
  )
})

test('公開済みの各訳で次の1段落だけを加え、CIと同じ整形と次回の原文照合を通す', async () => {
  const dir = 'src/content/stories/'
  const read = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
  const targets = new Map()
  const revisions = new Map()
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const source = read(dir + file)
    const slug = file.slice(0, -3)
    const next = source.trimEnd() + '\n\n検証用の段落です。\n'
    for (const locale of TRANSLATED_LOCALES) {
      const target = dir + locale + '/' + file
      if (!existsSync(target)) continue // published Japanese article awaiting its first translation
      const tr = read(target)
      if (
        storyParts(tr).fields.sourceHash !==
        'sha256:' + hashSourceText(source)
      )
        continue // a validated handoff may be in progress
      const delta = planStoryDelta(next, source, tr, slug, locale)
      assert.equal(delta.fields.length, 1, target)
      const data = delta.fill(['Verification paragraph.'])
      targets.set(target, buildTranslatedStory(next, data, slug, locale))
      revisions.set(target, { next, slug, locale })
    }
  }
  assert.ok(targets.size)
  const prepared = await pipeline.prepareStoryFiles(targets)
  const options = await resolveConfig(sourcePath)
  for (const [file, md] of prepared) {
    assert.ok(await check(md, { ...options, filepath: file }), file)
    const raw = storyParts(targets.get(file))
    assert.deepEqual(storyParts(md).fields, raw.fields, file)
    assert.equal(storyParts(md).body.trim(), raw.body.trim(), file)
    const { next, slug, locale } = revisions.get(file)
    assert.equal(raw.fields.sourceHash, 'sha256:' + hashSourceText(next), file)
    const follow = planStoryDelta(
      next + '\n次の検証用段落です。\n',
      next,
      md,
      slug,
      locale,
    )
    assert.deepEqual(
      follow.fields.map((f) => f.source),
      ['次の検証用段落です。'],
      file,
    )
  }
})
