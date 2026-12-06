import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import {
  collectFixed,
  fixedModule,
  fixedSourceHash,
  manifest,
  parsePending,
} from './pending-translations.mjs'
import { loadPending, hashText } from './stage-seo-translation.mjs'

import {
  createTranslationSourceContract,
  formatTranslationSourceMarker,
  isJapaneseTranslationSource,
  TRANSLATED_LOCALES,
} from './translation-source-contract.mjs'

const ZERO_SHA = '0000000000000000000000000000000000000000'
const COPILOT_API_BASE = 'https://api.githubcopilot.com'
const COPILOT_API_VERSION = '2026-01-09'
const COPILOT_INTEGRATION_ID = 'aceserver-portal-translation-task'
const SAFE_PATH_PATTERN = /^[A-Za-z0-9._/-]+$/u
const SHA_PATTERN = /^[a-f0-9]{40}$/u

export function parseChangedFiles(value) {
  if (!value?.trim()) return null

  const files = [
    ...new Set(
      value
        .split(',')
        .map((entry) => entry.trim().replaceAll('\\', '/'))
        .filter(Boolean),
    ),
  ]

  for (const file of files) {
    if (!SAFE_PATH_PATTERN.test(file) || !isJapaneseTranslationSource(file)) {
      throw new Error(`Unsupported Japanese translation source path: ${file}`)
    }
  }

  return files
}

export function resolveChangedFiles(manualFiles, detectedFiles) {
  const detected = [...new Set(detectedFiles)].sort()
  if (manualFiles === null) return detected

  const manual = [...new Set(manualFiles)].sort()
  if (
    manual.length !== detected.length ||
    manual.some((file, index) => file !== detected[index])
  ) {
    throw new Error(
      'Manually supplied Japanese source paths must exactly match the selected commit range.',
    )
  }
  return detected
}

export function normalizeSha(value) {
  const normalized = value?.trim().toLowerCase()
  if (!normalized || normalized === ZERO_SHA) return null
  if (!SHA_PATTERN.test(normalized)) {
    throw new Error(`Invalid Git SHA: ${value}`)
  }
  return normalized
}

export function isCmsCommitSubject(subject) {
  return /^cms: (?:create|update|delete|upload) /u.test(subject || '')
}

export function isPendingSeoUpdate({
  changedFiles,
  revisions,
  baseSha,
  headSha,
  readAt,
}) {
  if (!baseSha || !changedFiles.length) return false
  return changedFiles.every((file) => {
    const entry = revisions[file]
    if (!/^src\/content\/stories\/[A-Za-z0-9_-]+\.md$/.test(file) || !entry)
      return false
    const before = readAt(baseSha, file),
      after = readAt(headSha, file)
    if (
      typeof before !== 'string' ||
      typeof after !== 'string' ||
      hashText(before) !== entry.previousSourceHash ||
      hashText(after) !== entry.sourceHash ||
      hashText(entry.previousSource) !== entry.previousSourceHash
    )
      return false
    return TRANSLATED_LOCALES.every((locale) => {
      const translatedPath = file.replace(/\/([^/]+)$/, `/${locale}/$1`)
      const oldTranslation = readAt(baseSha, translatedPath),
        currentTranslation = readAt(headSha, translatedPath)
      return (
        typeof oldTranslation === 'string' &&
        typeof currentTranslation === 'string' &&
        hashText(oldTranslation) === entry.translations[locale] &&
        hashText(currentTranslation) === entry.translations[locale]
      )
    })
  })
}

export function isPendingNormalUpdate({
  changedFiles,
  baseSha,
  headSha,
  readAt,
  fixedAt = (commit) => collectFixed(process.cwd(), commit),
}) {
  if (!baseSha || !changedFiles.length) return false
  const before = parsePending(readAt(baseSha, manifest))
  const after = parsePending(readAt(headSha, manifest))
  return changedFiles.every((path) => {
    const source = readAt(headSha, path)
    const previous = readAt(baseSha, path)
    if (source === null || source === previous) return false
    if (path.startsWith('src/content/stories/')) {
      const entry = after.stories[path]
      if (
        !entry ||
        entry.sourceHash === before.stories[path]?.sourceHash ||
        entry.sourceHash !== hashText(source)
      )
        return false
      return TRANSLATED_LOCALES.every((locale) => {
        const translated = path.replace(/\/([^/]+)$/u, '/' + locale + '/$1')
        const prior = readAt(baseSha, translated)
        return (
          readAt(headSha, translated) === prior &&
          entry.translations[locale] ===
            (prior === null ? null : hashText(prior))
        )
      })
    }
    const entry = after.fixed
    const current = readAt(headSha, fixedModule)
    return Boolean(
      entry &&
      entry.sourceHash !== before.fixed?.sourceHash &&
      entry.sourceHash === fixedSourceHash(fixedAt(headSha)) &&
      current !== null &&
      current === readAt(baseSha, fixedModule) &&
      hashText(current) === entry.translationHash,
    )
  })
}
export function classifyCmsCommitSet(commits) {
  const contentCommits = commits.filter(
    (commit) => commit.parentShas.length < 2,
  )
  if (contentCommits.length === 0) return 'empty'

  const cmsCount = contentCommits.filter((commit) =>
    isCmsCommitSubject(commit.subject),
  ).length
  if (cmsCount === 0) return 'none'
  return cmsCount === contentCommits.length ? 'cms-only' : 'mixed'
}

function runGit(args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

export function readSourceFileAtCommit(sourceCommit, relativePath) {
  try {
    execFileSync('git', ['cat-file', '-e', `${sourceCommit}:${relativePath}`], {
      stdio: 'ignore',
    })
  } catch {
    return null
  }

  return execFileSync('git', ['show', `${sourceCommit}:${relativePath}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

function assertSourceCommitIsCurrentHistory(sourceCommit) {
  try {
    execFileSync('git', ['cat-file', '-e', `${sourceCommit}^{commit}`], {
      stdio: 'ignore',
    })
    execFileSync('git', ['merge-base', '--is-ancestor', sourceCommit, 'HEAD'], {
      stdio: 'ignore',
    })
  } catch {
    throw new Error(
      `Translation source commit is unavailable or not in current history: ${sourceCommit}`,
    )
  }
}

function listChangedFiles(baseSha, headSha) {
  const range = baseSha ? `${baseSha}..${headSha}` : `${headSha}^..${headSha}`
  const output = runGit([
    'diff',
    '--no-renames',
    '--name-only',
    '--diff-filter=ACMRD',
    range,
  ])
  if (!output) return []

  return [
    ...new Set(
      output
        .split(/\r?\n/u)
        .map((entry) => entry.trim().replaceAll('\\', '/'))
        .filter(
          (entry) =>
            SAFE_PATH_PATTERN.test(entry) && isJapaneseTranslationSource(entry),
        ),
    ),
  ]
}

function listCommits(baseSha, headSha) {
  const range = baseSha ? `${baseSha}..${headSha}` : `-n 1 ${headSha}`
  const args = baseSha
    ? ['log', '--format=%H%x00%P%x00%s', range]
    : ['log', '--format=%H%x00%P%x00%s', '-n', '1', headSha]
  const output = runGit(args)
  if (!output) return []

  return output.split(/\r?\n/u).map((line) => {
    const [sha, parents, subject = ''] = line.split('\0')
    return {
      sha,
      parentShas: parents ? parents.split(' ').filter(Boolean) : [],
      subject,
    }
  })
}

export function buildTranslationProblemStatement({
  repository,
  headSha,
  changedFiles,
  sourceMarker,
}) {
  if (
    typeof sourceMarker !== 'string' ||
    !sourceMarker.startsWith('<!-- portal-translation-source:')
  ) {
    throw new Error('A Portal translation source marker is required.')
  }
  const fixedSources = changedFiles.filter(
    (file) => !file.startsWith('src/content/stories/'),
  )
  const storySources = changedFiles.filter((file) =>
    file.startsWith('src/content/stories/'),
  )
  const marker = `translation-source-sha:${headSha}`

  return [
    'Aceserver Portal の日本語正本に追従する翻訳PRを作成してください。',
    '',
    marker,
    `Repository: ${repository}`,
    `Source commit: ${headSha}`,
    `Target locales: ${TRANSLATED_LOCALES.join(', ')}`,
    'PR source contract (copy this exact line into the PR body):',
    sourceMarker,
    'Changed Japanese source files:',
    ...changedFiles.map((file) => `- ${file}`),
    '',
    '必須条件:',
    '- 日本語正本は変更しない。',
    '- PR titleは「[翻訳] Aceserver Portalの日本語正本へ追従」と完全一致させる。',
    `- PR bodyへ「${marker}」を1回だけ含める。`,
    '- PR bodyへ上記のPR source contractを1文字も変えず、1回だけ含める。',
    '- Copilotが作成した同一repositoryのcopilot/ branchだけを使い、workflow、script、設定、依存関係は変更しない。',
    '- 固定ページ変更がある場合は src/i18n/translations.ts の対応する8言語だけを更新し、各localeのsourceHashを日本語固定コンテンツ全体のLF正規化SHA-256へ更新する。',
    '- Story変更がある場合は src/content/stories/{locale}/{slug}.md の対応ファイルだけを更新し、translationOfと日本語Story全体のLF正規化sourceHashを更新する。',
    '- 見出し構造、リンクの役割、画像、date、author、placeholder、URL、route、製品名、Minecraftコマンド、コード風tokenを壊さない。',
    '- Portal内部リンクとsystems.acecore.netのリンクは対象localeのprefixを使う。WIKIの可変情報をPortalへ複製しない。',
    '- 翻訳はCMSへ直接保存せず、このPRだけで変更する。',
    '- npm run format:check、npm run validate:content、npm run test:i18n、npm run buildを実行し、未実施や失敗はPR本文に明記する。',
    fixedSources.length
      ? `Fixed-content sources: ${fixedSources.join(', ')}`
      : 'Fixed-content sources: none',
    storySources.length
      ? `Story sources: ${storySources.join(', ')}`
      : 'Story sources: none',
  ].join('\n')
}

function repositoryInfo() {
  const repository = process.env.GITHUB_REPOSITORY?.trim()
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u.test(repository || '')) {
    throw new Error('GITHUB_REPOSITORY must be owner/repository')
  }
  const [owner, repo] = repository.split('/')
  return { owner, repo, repository }
}

async function requestJson(url, { token, method = 'GET', body, headers = {} }) {
  const response = await fetch(url, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': COPILOT_INTEGRATION_ID,
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const responseText = await response.text()
  if (!response.ok) {
    throw new Error(
      `API request failed: ${response.status} ${response.statusText}: ${responseText}`,
    )
  }
  return responseText ? JSON.parse(responseText) : {}
}

async function hasOpenTranslationPullRequest(owner, repo, sourceShaMarker) {
  const token = process.env.GITHUB_TOKEN?.trim()
  if (!token) throw new Error('GITHUB_TOKEN is required')

  for (let page = 1; ; page += 1) {
    const pullRequests = await requestJson(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=open&per_page=100&page=${page}`,
      { token },
    )
    if (
      pullRequests.some((pullRequest) =>
        pullRequest.body?.includes(sourceShaMarker),
      )
    ) {
      return true
    }
    if (pullRequests.length < 100) return false
  }
}

export function resolveTranslationTask() {
  const { owner, repo, repository } = repositoryInfo()
  const baseSha =
    normalizeSha(process.env.INPUT_BASE_SHA) ??
    normalizeSha(process.env.GITHUB_EVENT_BEFORE)
  const headSha =
    normalizeSha(process.env.INPUT_HEAD_SHA) ??
    normalizeSha(process.env.GITHUB_SHA) ??
    normalizeSha(runGit(['rev-parse', 'HEAD']))
  assertSourceCommitIsCurrentHistory(headSha)
  const manualFiles = parseChangedFiles(process.env.INPUT_CHANGED_FILES)
  const changedFiles = resolveChangedFiles(
    manualFiles,
    listChangedFiles(baseSha, headSha),
  )

  if (changedFiles.length === 0) {
    console.log('No Japanese translation sources changed.')
    return
  }

  if (process.env.GITHUB_EVENT_NAME === 'push') {
    const pendingSeo = isPendingSeoUpdate({
      changedFiles,
      revisions: loadPending(process.cwd()),
      baseSha,
      headSha,
      readAt: readSourceFileAtCommit,
    })
    const normal = isPendingNormalUpdate({
      changedFiles,
      baseSha,
      headSha,
      readAt: readSourceFileAtCommit,
    })
    const verified = pendingSeo || normal
    const classification = classifyCmsCommitSet(listCommits(baseSha, headSha))
    if (
      !verified &&
      (classification === 'none' || classification === 'empty')
    ) {
      console.log(
        'No direct CMS commit or verified Japanese translation handoff detected.',
      )
      return
    }
    if (!verified && classification === 'mixed') {
      throw new Error(
        'CMS and non-CMS commits are mixed; create the translation task manually after reviewing the source diff.',
      )
    }
  }

  return { owner, repo, repository, baseSha, headSha, changedFiles }
}

async function main() {
  const task = resolveTranslationTask()
  if (!task) return
  const { owner, repo, repository, headSha, changedFiles } = task
  const title = '[翻訳] Aceserver Portalの日本語正本へ追従'
  const sourceContract = createTranslationSourceContract({
    repository,
    sourceCommit: headSha,
    changedFiles,
    readSourceFile: (relativePath) =>
      readSourceFileAtCommit(headSha, relativePath),
  })
  const sourceMarker = formatTranslationSourceMarker(sourceContract, {
    secret: process.env.PORTAL_TRANSLATION_CONTRACT_SECRET,
  })
  const sourceShaMarker = `translation-source-sha:${headSha}`
  const problemStatement = buildTranslationProblemStatement({
    repository,
    headSha,
    changedFiles,
    sourceMarker,
  })
  if (process.env.INPUT_DRY_RUN === 'true') {
    console.log(JSON.stringify({ title, problemStatement }, null, 2))
    return
  }

  if (await hasOpenTranslationPullRequest(owner, repo, sourceShaMarker)) {
    console.log('An open translation PR already covers this source commit.')
    return
  }

  const token = process.env.COPILOT_AGENT_TOKEN?.trim()
  if (!token) throw new Error('COPILOT_AGENT_TOKEN is required')
  const job = await requestJson(
    `${COPILOT_API_BASE}/agents/swe/v1/jobs/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    {
      token,
      method: 'POST',
      headers: {
        'Copilot-Integration-Id': COPILOT_INTEGRATION_ID,
        'X-Github-Api-Version': COPILOT_API_VERSION,
      },
      body: {
        title,
        problem_statement: problemStatement,
        event_type: 'translation-pr',
      },
    },
  )
  console.log(`Started translation task ${job.id ?? job.job_id ?? 'unknown'}.`)
}

const entryUrl = process.argv[1] ? pathToFileURL(process.argv[1]).href : ''
if (import.meta.url === entryUrl) {
  await main()
}
