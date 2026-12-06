import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  hashSourceText,
  isJapaneseTranslationSource,
  normalizeSourceText,
  TRANSLATED_LOCALES,
} from './translation-source-contract.mjs'
import { loadPending as loadSeoPending } from './stage-seo-translation.mjs'

export const manifest = 'src/i18n/pending-translations.json'
export const fixedModule = 'src/i18n/translations.ts'
export const storyPrefix = 'src/content/stories/'
const empty = () => ({ version: 1, stories: {}, fixed: null })
const sha = /^[a-f0-9]{64}$/u
const fixedPath = (path) =>
  isJapaneseTranslationSource(path) && !path.startsWith(storyPrefix)
const storyPath = (path) =>
  isJapaneseTranslationSource(path) && path.startsWith(storyPrefix)
const optionalHash = (text) => (text === null ? null : hashSourceText(text))

export const translationPath = (source, locale) =>
  source.replace(/\/([^/]+)$/u, '/' + locale + '/$1')

function file(root, path) {
  try {
    return readFileSync(join(root, path), 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return null
    throw error
  }
}

function git(root, ...args) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 8_000_000,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trimEnd()
}

export function gitFile(root, ref, path) {
  try {
    return execFileSync('git', ['show', ref + ':' + path], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 8_000_000,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch {
    return null
  }
}

export function fixedSourceHash(sources) {
  return (
    'sha256:' +
    hashSourceText(
      Object.entries(sources)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([path, value]) => path + '\n' + normalizeSourceText(value))
        .join('\n'),
    )
  )
}

export function parsePending(text) {
  if (text === null) return empty()
  const value = JSON.parse(text)
  assert.deepEqual(Object.keys(value).sort(), ['fixed', 'stories', 'version'])
  assert.equal(value.version, 1)
  assert.ok(
    value.stories &&
      typeof value.stories === 'object' &&
      !Array.isArray(value.stories),
  )
  for (const [path, entry] of Object.entries(value.stories)) {
    assert.ok(storyPath(path), 'Invalid pending Story source path')
    assert.deepEqual(Object.keys(entry).sort(), [
      'previousSource',
      'previousSourceHash',
      'sourceHash',
      'translations',
    ])
    assert.ok(sha.test(entry.sourceHash))
    assert.ok(
      entry.previousSource === null || typeof entry.previousSource === 'string',
    )
    assert.equal(optionalHash(entry.previousSource), entry.previousSourceHash)
    assert.notEqual(entry.previousSourceHash, entry.sourceHash)
    assert.deepEqual(
      Object.keys(entry.translations).sort(),
      [...TRANSLATED_LOCALES].sort(),
    )
    for (const hash of Object.values(entry.translations))
      assert.ok(hash === null || sha.test(hash))
    assert.equal(
      entry.previousSource === null,
      Object.values(entry.translations).every((hash) => hash === null),
    )
  }
  if (value.fixed !== null) {
    const entry = value.fixed
    assert.deepEqual(Object.keys(entry).sort(), [
      'previousSourceHash',
      'previousSources',
      'sourceHash',
      'translationHash',
    ])
    assert.ok(/^sha256:[a-f0-9]{64}$/u.test(entry.sourceHash))
    assert.ok(sha.test(entry.translationHash))
    assert.ok(Object.keys(entry.previousSources).length)
    for (const [path, text] of Object.entries(entry.previousSources)) {
      assert.ok(fixedPath(path), 'Invalid pending fixed source path')
      assert.equal(typeof text, 'string')
    }
    assert.equal(
      fixedSourceHash(entry.previousSources),
      entry.previousSourceHash,
    )
    assert.notEqual(entry.previousSourceHash, entry.sourceHash)
  }
  return value
}

export function loadCurrent(root) {
  return parsePending(file(root, manifest))
}

export function collectFixed(root, ref) {
  const paths = ref
    ? git(
        root,
        'ls-tree',
        '-r',
        '--name-only',
        ref,
        'src/content/pages',
        'src/content/site',
      ).split('\n')
    : ['pages', 'site'].flatMap((directory) =>
        readdirSync(join(root, 'src/content', directory)).map(
          (name) => 'src/content/' + directory + '/' + name,
        ),
      )
  return Object.fromEntries(
    paths
      .filter(fixedPath)
      .sort()
      .map((path) => [path, ref ? gitFile(root, ref, path) : file(root, path)]),
  )
}

export function fixedBaseline(root) {
  const entry = loadCurrent(root).fixed
  if (!entry || optionalHash(file(root, fixedModule)) !== entry.translationHash)
    return null
  assert.equal(
    fixedSourceHash(collectFixed(root)),
    entry.sourceHash,
    'Pending fixed-content source changed',
  )
  return entry.previousSources
}

export function normalStoryBaseline(root, pending, path, locale, translated) {
  const entry = pending.stories[path]
  if (!entry || optionalHash(translated) !== entry.translations[locale])
    return undefined
  assert.equal(
    optionalHash(file(root, path)),
    entry.sourceHash,
    'Pending Japanese Story source changed',
  )
  return translated === null ? null : entry.previousSource
}

const moved = (path) =>
  new Error(
    'A source deletion or route move requires an explicit content migration: ' +
      path,
  )

export function stagedState(root, base) {
  assert.match(base, /^[a-f0-9]{40}$/u)
  const prior = parsePending(gitFile(root, base, manifest))
  const stories = { ...prior.stories }
  const seoPending = loadSeoPending(root)
  const storyFiles = new Set(
    [
      ...git(
        root,
        'ls-tree',
        '--name-only',
        base + ':' + storyPrefix.slice(0, -1),
      ).split('\n'),
      ...readdirSync(join(root, storyPrefix)),
    ]
      .map((name) => storyPrefix + name)
      .filter(storyPath),
  )
  for (const path of storyFiles) {
    const previousSource = gitFile(root, base, path)
    const source = file(root, path)
    const sourceHash = optionalHash(source)
    if (sourceHash === optionalHash(previousSource)) continue
    if (source === null) throw moved(path)
    const seo = seoPending[path]
    if (
      seo &&
      seo.sourceHash === optionalHash(previousSource) &&
      TRANSLATED_LOCALES.some(
        (locale) =>
          optionalHash(file(root, translationPath(path, locale))) ===
          seo.translations[locale],
      )
    )
      throw new Error('This Story already has an active SEO handoff.')
    const translations = Object.fromEntries(
      TRANSLATED_LOCALES.map((locale) => {
        const outputPath = translationPath(path, locale)
        const old = gitFile(root, base, outputPath)
        assert.equal(
          file(root, outputPath),
          old,
          'Japanese-only handoff must preserve each translated Story byte for byte',
        )
        return [locale, optionalHash(old)]
      }),
    )
    const existing = stories[path]
    const original =
      existing &&
      Object.entries(translations).every(
        ([locale, hash]) => hash === existing.translations[locale],
      )
        ? existing.previousSource
        : previousSource
    if (optionalHash(original) === sourceHash) delete stories[path]
    else
      stories[path] = {
        previousSource: original,
        previousSourceHash: optionalHash(original),
        sourceHash,
        translations,
      }
  }

  let fixed = prior.fixed
  const nextFixed = collectFixed(root)
  const previousFixed = collectFixed(root, base)
  const sourceHash = fixedSourceHash(nextFixed)
  if (sourceHash !== fixedSourceHash(previousFixed)) {
    assert.deepEqual(
      Object.keys(nextFixed),
      Object.keys(previousFixed),
      'Adding or removing a fixed route requires an explicit route migration',
    )
    const old = gitFile(root, base, fixedModule)
    assert.equal(
      file(root, fixedModule),
      old,
      'Japanese-only handoff must preserve the fixed translation module byte for byte',
    )
    const translationHash = optionalHash(old)
    const previousSources =
      fixed?.translationHash === translationHash
        ? fixed.previousSources
        : previousFixed
    fixed =
      sourceHash === fixedSourceHash(previousSources)
        ? null
        : {
            previousSources,
            previousSourceHash: fixedSourceHash(previousSources),
            sourceHash,
            translationHash,
          }
  }
  return parsePending(
    JSON.stringify({
      version: 1,
      stories: Object.fromEntries(Object.entries(stories).sort()),
      fixed,
    }),
  )
}

export function verifyHandoff(root, base) {
  const actual = loadCurrent(root)
  const old = parsePending(gitFile(root, base, manifest))
  if (JSON.stringify(actual) === JSON.stringify(old)) return
  assert.deepEqual(
    actual,
    stagedState(root, base),
    'Pending translation record must match the PR base and preserve existing translations',
  )
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const root = process.cwd()
  const [mode, explicitBase] = process.argv.slice(2)
  assert.ok(mode === 'stage' || mode === 'verify')
  const base = explicitBase || git(root, 'merge-base', 'HEAD', 'origin/main')
  if (mode === 'verify') verifyHandoff(root, base)
  else {
    writeFileSync(
      join(root, manifest),
      JSON.stringify(stagedState(root, base), null, 2) + '\n',
    )
    console.log('日本語原本と既存訳を照合し、翻訳引継ぎを記録しました。')
  }
}
