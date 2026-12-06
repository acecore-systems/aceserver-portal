import {
  fixedSourceText,
  fixedTranslationModule,
  pendingTranslationManifest,
} from '../../../src/i18n/fixed-handoff.ts'
import { CMS_REPOSITORY } from './_cms-policy.ts'
import type { ValidatedCmsAddition } from './_content-validation.ts'
import { GitHubApiError, githubJson, isRecord } from './_github-api.ts'

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
const normalize = (text: string) => text.replace(/\r\n?/gu, '\n')

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text))
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}
const sourceHash = async (files: Record<string, string>) =>
  'sha256:' + (await sha256(fixedSourceText(files)))

function encodeBytes(bytes: Uint8Array) {
  let text = ''
  for (let start = 0; start < bytes.length; start += 8192) {
    text += String.fromCharCode(...bytes.subarray(start, start + 8192))
  }
  return btoa(text)
}

export async function prepareCmsTranslationHandoff(
  additions: ValidatedCmsAddition[],
  mainSha: string,
  token: string,
): Promise<ValidatedCmsAddition | null> {
  const contentChanges = additions.filter(
    ({ path }) => path.startsWith('src/content/') && path.endsWith('.json'),
  )
  if (contentChanges.length === 0) return null
  const object = (name: string, path: string, fields: string) =>
    name +
    ': object(expression: ' +
    JSON.stringify(mainSha + ':' + path) +
    ') { ' +
    fields +
    ' }'
  const blob = '... on Blob { text isTruncated }'
  const tree = '... on Tree { entries { name type object { ' + blob + ' } } }'
  const statements = [
    object('pages', 'src/content/pages', tree),
    object('site', 'src/content/site', tree),
    object('translations', fixedTranslationModule, blob),
    object('pending', pendingTranslationManifest, blob),
  ].join('\n')
  const baseline = await githubJson<unknown>({
    path: '/graphql',
    method: 'POST',
    token,
    body: {
      query:
        'query CmsTranslationBaseline { repository(owner: ' +
        JSON.stringify(CMS_REPOSITORY.owner) +
        ', name: ' +
        JSON.stringify(CMS_REPOSITORY.name) +
        ') { ' +
        statements +
        ' } }',
    },
  })
  if (
    !isRecord(baseline) ||
    !isRecord(baseline.data) ||
    !isRecord(baseline.data.repository) ||
    (Array.isArray(baseline.errors) && baseline.errors.length > 0)
  ) {
    throw new GitHubApiError('翻訳用の前回原本を読み込めませんでした。', 502)
  }
  const repository = baseline.data.repository
  const text = (item: unknown) => {
    if (
      !isRecord(item) ||
      item.isTruncated !== false ||
      typeof item.text !== 'string'
    ) {
      throw new GitHubApiError('翻訳用の原本または既存訳が不正です。', 502)
    }
    return item.text
  }
  const files = new Map<string, string>()
  for (const directory of ['pages', 'site'] as const) {
    const group = repository[directory]
    if (!isRecord(group) || !Array.isArray(group.entries)) {
      throw new GitHubApiError('翻訳用の原本一覧を読み込めませんでした。', 502)
    }
    for (const item of group.entries) {
      if (
        !isRecord(item) ||
        typeof item.name !== 'string' ||
        !/^[a-zA-Z0-9._-]+\.json$/u.test(item.name)
      )
        continue
      if (
        directory === 'site' &&
        !['announcements.json', 'navigation.json', 'settings.json'].includes(
          item.name,
        )
      )
        continue
      if (item.type !== 'blob')
        throw new GitHubApiError('翻訳用の原本一覧が不正です。', 502)
      files.set('src/content/' + directory + '/' + item.name, text(item.object))
    }
  }
  const fixed = [...files.keys()].sort()
  const previous = Object.fromEntries(
    fixed.map((path) => [path, files.get(path)!]),
  )
  const updated = { ...previous }
  for (const { path, contents } of contentChanges) {
    if (!files.has(path))
      throw new GitHubApiError(
        '翻訳対象の固定原本が見つかりませんでした。',
        502,
      )
    updated[path] = decoder.decode(
      Uint8Array.from(atob(contents), (character) => character.charCodeAt(0)),
    )
  }
  const [previousHash, currentHash, translationHash] = await Promise.all([
    sourceHash(previous),
    sourceHash(updated),
    sha256(normalize(text(repository.translations))),
  ])
  if (currentHash === previousHash) return null

  const prior = repository.pending === null ? null : text(repository.pending)
  const pending: unknown =
    prior === null
      ? { version: 1, stories: {}, fixed: null }
      : JSON.parse(prior)
  if (
    !isRecord(pending) ||
    pending.version !== 1 ||
    !isRecord(pending.stories) ||
    !(pending.fixed === null || isRecord(pending.fixed))
  ) {
    throw new GitHubApiError('翻訳引継ぎの記録が不正です。', 502)
  }
  let previousSources = previous
  if (pending.fixed && pending.fixed.translationHash === translationHash) {
    const saved = pending.fixed.previousSources
    if (!isRecord(saved) || Object.keys(saved).length !== fixed.length) {
      throw new GitHubApiError('翻訳用の保存済み原本が不正です。', 502)
    }
    previousSources = Object.fromEntries(
      fixed.map((path) => {
        const value = saved[path]
        if (typeof value !== 'string')
          throw new GitHubApiError('翻訳用の保存済み原本が不正です。', 502)
        return [path, value]
      }),
    )
  }
  const previousSourceHash = await sourceHash(previousSources)
  const next = {
    version: 1,
    stories: pending.stories,
    fixed:
      currentHash === previousSourceHash
        ? null
        : {
            previousSources,
            previousSourceHash,
            sourceHash: currentHash,
            translationHash,
          },
  }
  const bytes = encoder.encode(JSON.stringify(next, null, 2) + '\n')
  if (bytes.length > 8 * 1024 * 1024)
    throw new GitHubApiError('翻訳引継ぎの記録が大きすぎます。', 422)
  return {
    path: pendingTranslationManifest,
    contents: encodeBytes(bytes),
    byteSize: bytes.length,
  }
}
