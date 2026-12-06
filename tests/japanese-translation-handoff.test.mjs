import { hashSourceText } from '../scripts/translation-source-contract.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { isPendingNormalUpdate } from '../scripts/create-translation-task.mjs'
import {
  collectFixed,
  fixedBaseline,
  gitFile,
  loadCurrent,
  manifest,
  normalStoryBaseline,
  stagedState,
  translationPath,
  verifyHandoff,
} from '../scripts/pending-translations.mjs'
import { projectFixedSource } from '../scripts/portal-batch-content.mjs'
import { TRANSLATED_LOCALES } from '../scripts/translation-source-contract.mjs'

const source = 'src/content/stories/example.md'
const newSource = 'src/content/stories/new.md'
const fixed = 'src/content/pages/top.json'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'portal-ja-handoff-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  const write = (path, value) => {
    const absolute = join(root, path)
    mkdirSync(dirname(absolute), { recursive: true })
    writeFileSync(absolute, value)
  }
  git('init', '-b', 'main')
  git('config', 'user.email', 'fixture@example.invalid')
  git('config', 'user.name', 'Fixture')
  write(source, '日本語の元原稿\n')
  write(fixed, '{"title":"固定正本"}\n')
  write('src/content/site/navigation.json', '{"items":[]}\n')
  write('src/i18n/translations.ts', 'unchanged module\n')
  for (const locale of TRANSLATED_LOCALES)
    write(translationPath(source, locale), 'unchanged ' + locale + '\n')
  const commit = () => {
    git('add', '.')
    git('commit', '-m', 'fixture')
    return git('rev-parse', 'HEAD')
  }
  const base = commit()
  const stage = () =>
    write(manifest, JSON.stringify(stagedState(root, base)) + '\n')
  const handoff = (head, changedFiles) =>
    isPendingNormalUpdate({
      changedFiles,
      baseSha: base,
      headSha: head,
      readAt: (sha, path) => gitFile(root, sha, path),
      fixedAt: (sha) => collectFixed(root, sha),
    })
  return { root, write, base, stage, commit, handoff }
}

test('通常の日本語改訂・新規Story・固定ページを一つのPRから共通翻訳受付に引き継ぐ', (t) => {
  const f = fixture(t)
  f.write(source, '日本語の新原稿\n')
  f.write(newSource, '新規の日本語記事\n')
  f.write(fixed, '{"title":"更新した固定正本"}\n')
  f.stage()
  verifyHandoff(f.root, f.base)
  const pending = loadCurrent(f.root)
  assert.equal(
    normalStoryBaseline(f.root, pending, source, 'en', 'unchanged en\n'),
    '日本語の元原稿\n',
  )
  assert.equal(
    normalStoryBaseline(f.root, pending, newSource, 'en', null),
    null,
  )
  assert.equal(fixedBaseline(f.root)[fixed], '{"title":"固定正本"}\n')
  const head = f.commit()
  assert.equal(f.handoff(head, [source, newSource, fixed]), true)
  assert.equal(f.handoff(head, ['src/content/stories/unrelated.md']), false)
})

test('通常引継ぎは既訳改変・偽baseline・古い原稿を認めない', (t) => {
  const f = fixture(t)
  f.write(source, '日本語の新原稿\n')
  f.write(translationPath(source, 'en'), 'unauthorized changed translation\n')
  assert.throws(f.stage, /preserve each translated Story/)
  f.write(translationPath(source, 'en'), 'unchanged en\n')
  f.stage()
  const pending = JSON.parse(readFileSync(join(f.root, manifest), 'utf8'))
  pending.stories[source].sourceHash = '0'.repeat(64)
  f.write(manifest, JSON.stringify(pending))
  assert.throws(() => verifyHandoff(f.root, f.base), /match the PR base/)
  f.stage()
  f.write(source, '再度更新した原稿\n')
  assert.throws(
    () =>
      normalStoryBaseline(
        f.root,
        loadCurrent(f.root),
        source,
        'en',
        'unchanged en\n',
      ),
    /source changed/,
  )
})

test('明示的に訳を更新したPRは通常の手動翻訳として扱い、自動受付しない', (t) => {
  const f = fixture(t)
  f.write(source, '日本語の新原稿\n')
  const hash = hashSourceText('日本語の新原稿\n')
  for (const locale of TRANSLATED_LOCALES) {
    f.write(
      translationPath(source, locale),
      'explicit new translation ' +
        locale +
        '\nsourceHash: sha256:' +
        hash +
        '\n',
    )
  }
  f.stage()
  assert.deepEqual(loadCurrent(f.root).stories, {})
  verifyHandoff(f.root, f.base)
  const head = f.commit()
  assert.equal(f.handoff(head, [source]), false)
  assert.equal(
    normalStoryBaseline(
      f.root,
      loadCurrent(f.root),
      source,
      'en',
      'explicit new translation en',
    ),
    undefined,
  )
})

test('Batchは通常の固定ナビゲーションの表示文言を翻訳対象に含める', () => {
  const value = projectFixedSource(
    'src/content/site/navigation.json',
    '{"items":[{"href":"/stories/","text":"読みもの"}]}',
  )
  assert.deepEqual(value, { navigation: { '/stories/': '読みもの' } })
})
