import { isDeepStrictEqual } from 'node:util'
import { format, resolveConfig } from 'prettier'
import { extractMarkdownTargets } from './markdown-targets.mjs'
import { storyParts, assertTranslatedText } from './portal-batch-content.mjs'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  readSourceFileAtCommit,
  resolveTranslationTask,
} from './create-translation-task.mjs'
import {
  areTranslationSourcesCurrent,
  createTranslationSourceContract,
  formatTranslationSourceMarker,
  hashSourceText,
  parseTranslationSourceMarker,
  TRANSLATED_LOCALES,
} from './translation-source-contract.mjs'
import { writeFixedTranslations } from './portal-batch-fixed.mjs'
import {
  BATCH_BRANCH,
  BATCH_TITLE,
  batchRequests,
  assertBatchBudget,
  buildTasks,
  fixedHash,
  hashPublishedFile,
  META_TITLE,
  MODULE,
  parseOutput,
  signBatchReceipt,
  translatedChanges,
  loadFixedTranslations,
  requiresInference,
  fixedSources,
} from './portal-batch-plan.mjs'

import { collectDelta, deltaRows } from './portal-delta-retry.mjs'
import {
  isMetaRoute,
  loadMetaRoute,
  dispatchMeta,
  collectMeta,
} from './portal-meta-background.mjs'
const JOURNAL = 'automation/portal-translation-journal'
const DIR = '.portal-translation-batch'
const PHASES = [
  'translation',
  'review',
  'translation-retry',
  'review-retry',
  'review-api-retry',
  'review-api-retry-retry',
]
const TERMINAL = new Set(['failed', 'expired', 'cancelled'])
const shaPattern = /^[a-f0-9]{40}$/u
const hashPattern = /^[a-f0-9]{64}$/u
const endpoint = '/v1/responses'
const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
const mainSha = () => git('rev-parse', 'HEAD')
const toContent = (value) =>
  Buffer.from(JSON.stringify(value) + '\n').toString('base64')
const fromContent = (value) =>
  JSON.parse(Buffer.from(value, 'base64').toString('utf8'))

// Never include raw provider messages, request data or identifiers in public CI.
async function providerFailure(response, path, method) {
  const action =
    path === '/batches' ? 'Batch' : path === '/files' ? 'File' : 'Provider'
  const { error } = (await response.json().catch(() => ({}))) ?? {}
  const values = [error?.code, error?.type, error?.param, error?.message]
    .filter((v) => typeof v === 'string')
    .join(' ')
  const reason =
    [
      [
        /billing|hard.limit|insufficient.quota|credit.balance|funds/i,
        'billing-or-quota',
      ],
      [/enqueued|queue.limit|rate.limit/i, 'queue-limit'],
      [
        /model.not.found|model.*access|access.*model|model.*not.*(support|available)|invalid.model/i,
        'model-access',
      ],
      [/service_tier/i, 'service-tier'],
      [/completion_window/i, 'completion-window'],
      [/metadata/i, 'metadata'],
      [/custom_id/i, 'custom-id'],
      [/input_file|file.*(ready|process|empty|invalid|purpose)/i, 'input-file'],
      [/jsonl|invalid.json/i, 'jsonl-format'],
      [/endpoint/i, 'endpoint'],
      [/permission|scope/i, 'permission'],
      [/model/i, 'model'],
    ].find(([pattern]) => pattern.test(values))?.[1] ?? 'unclassified'
  return new Error(
    action +
      ' API request failed (' +
      method +
      ' ' +
      response.status +
      ', ' +
      reason +
      ').',
  )
}

export function createTranslationClients(env, fetchImpl = fetch) {
  const repo = env.GITHUB_REPOSITORY
  if (
    !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u.test(repo ?? '') ||
    !env.GITHUB_TOKEN ||
    !(env.OPENAI_TRANSLATION_API_KEY || env.META_TRANSLATION_API_KEY)
  ) {
    throw new Error(
      'Portal Batch requires repository automation credentials and a scoped provider key.',
    )
  }
  const request = async (
    base,
    token,
    path,
    { method = 'GET', body, statuses = [] } = {},
  ) => {
    if (!token?.trim()) throw new Error('Missing scoped provider key.')
    const isJson = body !== undefined && !(body instanceof FormData)
    const response = await fetchImpl(base + path, {
      method,
      body: isJson ? JSON.stringify(body) : body,
      headers: {
        Authorization: 'Bearer ' + token,
        ...(isJson ? { 'Content-Type': 'application/json' } : {}),
        ...(base.startsWith('https://api.github.com')
          ? {
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            }
          : {}),
      },
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    })
    if (!response.ok && !statuses.includes(response.status)) {
      if (base === 'https://api.openai.com/v1')
        throw await providerFailure(response, path, method)
      throw new Error(
        'Translation API request failed (' +
          method +
          ' ' +
          response.status +
          ').',
      )
    }
    return response
  }
  return {
    repo,
    github: (path, options) =>
      request(
        'https://api.github.com/repos/' + repo,
        env.GITHUB_TOKEN,
        path,
        options,
      ),
    metaEnabled: Boolean(env.META_TRANSLATION_API_KEY?.trim()),
    meta: (path, options) =>
      request(
        'https://api.meta.ai/v1',
        env.META_TRANSLATION_API_KEY,
        path,
        options,
      ),
    openai: (path, options) =>
      request(
        'https://api.openai.com/v1',
        env.OPENAI_TRANSLATION_API_KEY,
        path,
        options,
      ),
  }
}

function journalStore(api) {
  const path = (key) => '/contents/' + DIR + '/active/' + key + '.json'
  const archivePath = (key) =>
    '/contents/' + DIR + '/archive/' + key.slice(0, 2) + '/' + key + '.json'
  const read = async (location) => {
    const response = await api.github(
      location + '?ref=' + encodeURIComponent(JOURNAL),
      { statuses: [404] },
    )
    if (!response.ok) return null
    const file = await response.json()
    return { sha: file.sha, state: fromContent(file.content) }
  }
  const write = async (location, state, sha) => {
    const response = await api.github(location, {
      method: 'PUT',
      statuses: [409, 422],
      body: {
        branch: JOURNAL,
        message: '翻訳Batchの進行状態を記録',
        content: toContent(state),
        ...(sha ? { sha } : {}),
      },
    })
    return response.ok
      ? { sha: (await response.json()).content.sha, state }
      : null
  }
  return {
    async ensure() {
      const ref = await api.github('/git/ref/heads/' + JOURNAL, {
        statuses: [404],
      })
      if (ref.ok) return
      await api.github('/git/refs', {
        method: 'POST',
        statuses: [422],
        body: { ref: 'refs/heads/' + JOURNAL, sha: mainSha() },
      })
    },
    async read(key) {
      return (await read(archivePath(key))) ?? read(path(key))
    },
    async write(key, state, sha) {
      if (await read(archivePath(key))) return null
      return write(path(key), state, sha)
    },
    async finish(key, current, disposition) {
      const state = { ...current.state, disposition }
      const archived =
        (await read(archivePath(key))) ?? (await write(archivePath(key), state))
      if (!archived?.state.disposition)
        throw new Error('Could not archive the terminal translation receipt.')
      const source = await read(path(key))
      if (source && source.sha === current.sha) {
        await api.github(path(key), {
          method: 'DELETE',
          statuses: [404, 409, 422],
          body: {
            branch: JOURNAL,
            sha: current.sha,
            message: '完了した翻訳Batchを活性一覧から除外',
          },
        })
      }
    },
    async removeArchived(key) {
      const source = await read(path(key))
      if (source) await this.finish(key, source, 'complete')
    },
    async keys() {
      const response = await api.github(
        '/contents/' + DIR + '/active?ref=' + encodeURIComponent(JOURNAL),
        { statuses: [404] },
      )
      if (!response.ok) return []
      const files = await response.json()
      if (files.length >= 1000)
        throw new Error('Portal Batch journal exceeds the directory limit.')
      return files
        .map(({ name }) => name.slice(0, -5))
        .filter((key) => hashPattern.test(key))
    },
  }
}

function workKey(plan, contract) {
  return hashSourceText(
    JSON.stringify([
      plan.repository,
      contract.sources,
      plan.fixedHash,
      plan.sourceVersions,
    ]),
  )
}
function assertPlan(receipt, key, env, repo) {
  const { plan, approval } = receipt
  if (
    !plan ||
    plan.repository !== repo ||
    !shaPattern.test(plan.base) ||
    !shaPattern.test(plan.head) ||
    (plan.fixedBase !== null && !shaPattern.test(plan.fixedBase)) ||
    !Array.isArray(plan.paths) ||
    plan.paths.length === 0 ||
    typeof plan.route?.model !== 'string' ||
    !(isMetaRoute(plan.route)
      ? plan.deltaVersion === 1
      : plan.route.provider === undefined && plan.route.effort === 'medium') ||
    !Array.isArray(plan.sourceVersions) ||
    plan.sourceVersions.length !== plan.paths.length ||
    !plan.sourceVersions.every((version) => shaPattern.test(version)) ||
    !receipt.phases ||
    Object.keys(receipt.phases).some((phase) => !PHASES.includes(phase)) ||
    signBatchReceipt({ plan }, env.PORTAL_TRANSLATION_CONTRACT_SECRET) !==
      approval
  ) {
    throw new Error('Portal Batch journal has an invalid signed plan.')
  }
  const contract = parseTranslationSourceMarker(plan.marker, {
    secret: env.PORTAL_TRANSLATION_CONTRACT_SECRET,
  })
  if (
    workKey(plan, contract) !== key ||
    contract.repository !== repo ||
    contract.sourceCommit !== plan.head ||
    JSON.stringify(contract.sources.map(({ path }) => path)) !==
      JSON.stringify(plan.paths)
  )
    throw new Error('Portal Batch contract does not match its plan.')
  return contract
}

async function locateBatch(api, key, phase, fileId) {
  let after
  for (let page = 0; page < 20; page += 1) {
    const params = new URLSearchParams({
      limit: '100',
      ...(after ? { after } : {}),
    })
    const {
      data,
      has_more: more,
      last_id: last,
    } = await (await api.openai('/batches?' + params)).json()
    const result = data.filter(
      (batch) =>
        batch.metadata?.portal_plan === key &&
        batch.metadata?.portal_phase === phase &&
        batch.input_file_id === fileId,
    )
    if (
      data.some(
        (batch) => batch.input_file_id === fileId && !result.includes(batch),
      )
    )
      throw new Error('Batch file has conflicting metadata.')
    if (result.length > 1)
      throw new Error('Provider returned duplicate Batch IDs.')
    if (result.length) return result[0]
    if (more === false) return null
    if (more !== true) break
    if (!last || last === after) break
    after = last
  }
  throw new Error('Provider Batch list is incomplete.')
}

async function locateInputFile(api, filename, expectedHash) {
  let after
  for (let page = 0; page < 20; page += 1) {
    const params = new URLSearchParams({
      purpose: 'batch',
      limit: '100',
      ...(after ? { after } : {}),
    })
    const {
      data,
      has_more: more,
      last_id: last,
    } = await (await api.openai('/files?' + params)).json()
    const found = data.filter((file) => file.filename === filename)
    if (found.length > 1)
      throw new Error('Provider returned duplicate translation input files.')
    if (found.length) {
      if (
        hashSourceText(await readBatchFile(api, found[0].id)) !== expectedHash
      )
        throw new Error('Recovered input file does not match its journal hash.')
      return found[0]
    }
    if (!more) return null
    if (!last || last === after) break
    after = last
  }
  throw new Error('Provider Files list is incomplete.')
}
export async function dispatchPhase({
  api,
  store,
  key,
  current,
  phase,
  input,
  confirmedRejection = false,
}) {
  if (isMetaRoute(current.state.plan?.route)) {
    if (!api.metaEnabled || confirmedRejection)
      throw new Error('Meta credentials unavailable or incompatible recovery.')
    return dispatchMeta({ api, store, key, current, phase, input })
  }
  const operation = current.state.phases[phase]
  if (operation?.id) return current
  const inputHash = hashSourceText(input)
  const save = (next) =>
    store.write(
      key,
      {
        ...current.state,
        phases: { ...current.state.phases, [phase]: { ...next, inputHash } },
      },
      current.sha,
    )
  if (operation && operation.inputHash !== inputHash)
    throw new Error('Saved Batch input hash is invalid.')
  if (operation?.fileId) {
    if (!/^file[-_][A-Za-z0-9_-]+$/u.test(operation.fileId))
      throw new Error('Saved Batch input identity is invalid.')
    const found = await locateBatch(api, key, phase, operation.fileId)
    if (
      !found &&
      confirmedRejection &&
      phase === 'translation' &&
      !operation.recoveryAttempted
    ) {
      const file = await readBatchFile(api, operation.fileId)
      if (hashSourceText(file) !== inputHash)
        throw new Error('Saved Batch file differs from the approved input.')
      const claim = await save({
        fileId: operation.fileId,
        recoveryAttempted: true,
      })
      if (!claim) return null
      current = claim
      return create(operation.fileId)
    }
    if (!found) {
      console.log(
        'Batch creation outcome is uncertain; awaiting reconciliation without resending.',
      )
      return null
    }
    return save({ ...operation, id: found.id })
  }
  const filename =
    'portal-' + key + '-' + phase + '-' + inputHash.slice(0, 12) + '.jsonl'
  let upload
  if (operation) {
    if (operation.filename !== filename)
      throw new Error('Saved upload intent is invalid.')
    upload = await locateInputFile(api, filename, inputHash)
    if (!upload) {
      console.log(
        'Batch file upload outcome is uncertain; awaiting reconciliation without resending.',
      )
      return null
    }
  } else {
    const preparing = await save({ filename })
    if (!preparing) return null
    current = preparing
    const data = new FormData()
    data.set('purpose', 'batch')
    data.set('file', new Blob([input], { type: 'application/jsonl' }), filename)
    upload = await (
      await api.openai('/files', { method: 'POST', body: data })
    ).json()
  }
  if (!/^file[-_][A-Za-z0-9_-]+$/u.test(upload.id ?? ''))
    throw new Error('Provider returned an invalid file ID.')
  const claimed = await save({ fileId: upload.id })
  if (!claimed) return null
  current = claimed
  return create(upload.id)
  async function create(fileId) {
    const result = await (
      await api.openai('/batches', {
        method: 'POST',
        body: {
          input_file_id: fileId,
          endpoint,
          completion_window: '24h',
          metadata: { portal_plan: key, portal_phase: phase },
        },
      })
    ).json()
    if (!/^batch_[A-Za-z0-9_-]+$/u.test(result.id ?? ''))
      throw new Error('Provider returned an invalid Batch ID.')
    return save({ fileId, id: result.id })
  }
}

async function readBatchFile(api, id) {
  if (!/^file[-_][A-Za-z0-9_-]+$/u.test(id ?? ''))
    throw new Error('Batch output file ID is invalid.')
  return (await api.openai('/files/' + id + '/content')).text()
}

async function phaseOutput(
  api,
  key,
  phase,
  operation,
  tasks,
  route,
  delta = false,
) {
  if (isMetaRoute(route)) return collectMeta(api, key, phase, operation, tasks)
  if (!/^batch_[A-Za-z0-9_-]+$/u.test(operation.id))
    throw new Error('Invalid saved Batch ID.')
  const result = await (await api.openai('/batches/' + operation.id)).json()
  if (
    result.id !== operation.id ||
    result.input_file_id !== operation.fileId ||
    result.endpoint !== endpoint ||
    result.metadata?.portal_plan !== key ||
    result.metadata?.portal_phase !== phase
  )
    throw new Error('Batch receipt does not match the submitted work.')
  if (result.status !== 'expired' && TERMINAL.has(result.status))
    throw new Error('Batch terminated; no automatic resubmission was made.')
  if (!['completed', 'expired'].includes(result.status)) return null
  const partial = result.status === 'expired'
  const raw = result.output_file_id
    ? await readBatchFile(api, result.output_file_id)
    : ''
  if (delta) {
    const errors = result.error_file_id
      ? await readBatchFile(api, result.error_file_id)
      : ''
    return deltaRows(raw + '\n' + errors, tasks, route.model)
  }
  const output = parseOutput(raw, tasks, route.model, { partial })
  if (!partial) return { output, expired: false }
  const candidates = tasks.filter(
    (task) => requiresInference(task) && !Object.hasOwn(output, task.id),
  )
  if (!candidates.length) return { output, expired: false }
  const errors = await readBatchFile(api, result.error_file_id)
  const expiredRows = new Set()
  for (const line of errors.trim().split('\n').filter(Boolean)) {
    const row = JSON.parse(line)
    if (
      row.error?.code !== 'batch_expired' ||
      !candidates.some((task) => task.id === row.custom_id) ||
      expiredRows.has(row.custom_id)
    )
      throw new Error('A Batch failure cannot safely be retried.')
    expiredRows.add(row.custom_id)
  }
  if (expiredRows.size !== candidates.length)
    throw new Error('Batch expiry does not account for every missing result.')
  return { output, expired: true, candidates }
}

export async function completePhase({
  api,
  store,
  key,
  current,
  phase,
  input,
  tasks,
  route,
  retry,
}) {
  current = await dispatchPhase({ api, store, key, current, phase, input })
  if (!current?.state.phases[phase]?.id) return null
  const result = await phaseOutput(
    api,
    key,
    phase,
    current.state.phases[phase],
    tasks,
    route,
  )
  if (!result) return null
  if (!result.expired) return { current, output: result.output }
  const retryPhase = phase + '-retry'
  const candidates = result.candidates
  if (!current.state.phases[retryPhase] && retry !== key) {
    console.log(
      'Batch expired with ' +
        candidates.length +
        ' explicitly unexecuted rows; manual retry key: ' +
        key,
    )
    return null
  }
  if (candidates.length > 20)
    throw new Error('Retry exceeds the limit of 20 unexecuted requests.')
  const selected = new Set(candidates.map(({ id }) => id))
  const inputSubset =
    input
      .trim()
      .split('\n')
      .filter((row) => selected.has(JSON.parse(row).custom_id))
      .join('\n') + '\n'
  current = await dispatchPhase({
    api,
    store,
    key,
    current,
    phase: retryPhase,
    input: inputSubset,
  })
  if (!current?.state.phases[retryPhase]?.id) return null
  const retried = await phaseOutput(
    api,
    key,
    retryPhase,
    current.state.phases[retryPhase],
    candidates,
    route,
  )
  if (!retried) return null
  if (retried.expired)
    throw new Error('The one allowed Batch retry has expired.')
  return { current, output: { ...result.output, ...retried.output } }
}
function isCurrent(plan, contract, checkout = mainSha()) {
  if (
    !areTranslationSourcesCurrent(contract, {
      readSourceFile: (path) => readSourceFileAtCommit(checkout, path),
    })
  )
    return false
  return !plan.fixedHash || fixedHash(checkout) === plan.fixedHash
}

async function legacyOwnsSource(api, contract, secret) {
  const result = await (
    await api.github('/pulls?state=open&base=main&per_page=100')
  ).json()
  if (result.length >= 100)
    throw new Error('Cannot establish legacy translation ownership.')
  return result.some((pr) => {
    if (
      pr.user?.login !== 'copilot-swe-agent[bot]' ||
      pr.head?.repo?.full_name?.toLowerCase() !== api.repo.toLowerCase() ||
      !pr.head?.ref?.startsWith('copilot/') ||
      pr.title !== '[翻訳] Aceserver Portalの日本語正本へ追従'
    )
      return false
    let prior
    try {
      prior = parseTranslationSourceMarker(pr.body, { secret })
    } catch {
      return false
    }
    return (
      prior?.repository.toLowerCase() === contract.repository.toLowerCase() &&
      contract.sources.every(({ path, hash }) =>
        prior.sources.some(
          (source) => source.path === path && source.hash === hash,
        ),
      )
    )
  })
}
export function storyNeedsTranslation(
  path,
  checkout,
  read = readSourceFileAtCommit,
) {
  if (!path.startsWith('src/content/stories/')) return false
  const source = read(checkout, path)
  const name = path.split('/').at(-1)
  return TRANSLATED_LOCALES.some((locale) => {
    const translated = read(
      checkout,
      'src/content/stories/' + locale + '/' + name,
    )
    if (source === null) return translated !== null
    if (!translated) return true
    try {
      return (
        storyParts(translated).fields.sourceHash !==
        'sha256:' + hashSourceText(source)
      )
    } catch {
      // Malformed frontmatter must not suppress preparation and its checks.
      return true
    }
  })
}

export function storyGroups(stories, fixed) {
  return [...stories.map((path) => [path]), ...(fixed.length ? [fixed] : [])]
}

// Keep group-local failures visible without publishing provider payloads or
// abandoning independent articles. The aggregate ceiling is still checked
// before any journal write or paid request.
export async function submitGroups(
  groups,
  prepare,
  dispatch,
  report = console.error,
) {
  const prepared = []
  let failed = 0
  function hold(paths, stage) {
    failed++
    const scope =
      paths.length === 1 &&
      /^src\/content\/stories\/[\w.-]+\.md$/u.test(paths[0])
        ? paths[0]
        : 'fixed content'
    report(
      '::error::Portal translation ' +
        stage +
        ' failed for ' +
        scope +
        '. Check the baseline and receipts before retrying.',
    )
  }
  for (const paths of groups) {
    try {
      const work = await prepare(paths)
      if (work) prepared.push({ paths, work })
    } catch {
      hold(paths, 'prepare')
    }
  }
  assertBatchBudget(
    prepared.flatMap(({ work: { input } }) =>
      input
        ? input
            .trim()
            .split('\n')
            .map((line) => JSON.parse(line))
        : [],
    ),
  )
  for (const { paths, work } of prepared) {
    try {
      await dispatch(work)
    } catch {
      hold(paths, 'dispatch')
    }
  }
  if (failed) throw new Error(failed + ' translation group(s) need review.')
}

// A published intent may predate formatting. Reconstruct its original bytes
// and let publish() check the signed hashes before touching the branch.
export async function prepareStoryFiles(stories, publication) {
  if (publication && !Object.hasOwn(publication, 'storyFormat'))
    return new Map(stories)
  if (publication && publication.storyFormat !== 1)
    throw new Error('Unknown signed Story format.')
  const files = new Map()
  for (const [path, raw] of stories) {
    if (raw === null) {
      files.set(path, null)
      continue
    }
    const text = await format(raw, {
      ...(await resolveConfig(path)),
      filepath: path,
    })
    const before = storyParts(raw)
    const after = storyParts(text)
    if (!isDeepStrictEqual(before.fields, after.fields))
      throw new Error('Story formatting changed frontmatter.')
    if (before.body !== after.body) {
      assertTranslatedText(before.body, after.body, { markdown: true })
      const links = (md) => {
        const { links, images, missingReferences } = extractMarkdownTargets(md)
        return [
          links.map((x) => x.target),
          images.map((x) => [x.target, x.alt]),
          missingReferences.map((x) => x.label),
        ]
      }
      if (!isDeepStrictEqual(links(before.body), links(after.body)))
        throw new Error('Story formatting changed links or images.')
    }
    files.set(path, text)
  }
  return files
}

async function pendingFixedChanges(headSha, checkout) {
  const translations = await loadFixedTranslations(
    readSourceFileAtCommit(checkout, MODULE),
  )
  const translatedFixedHashes = new Set(
    TRANSLATED_LOCALES.map((l) => translations[l]?.sourceHash),
  )
  if (translatedFixedHashes.size !== 1 || translatedFixedHashes.has(undefined))
    throw new Error(
      'Fixed-content translations disagree about their last source version.',
    )
  const [expected] = translatedFixedHashes
  if (expected === fixedHash(checkout)) return
  const history = git(
    'log',
    '-n',
    '80',
    '--format=%H',
    headSha,
    '--',
    'src/content/pages',
    'src/content/site',
  ).split('\n')
  const fixedBase = history.find(
    (candidate) => fixedHash(candidate) === expected,
  )
  if (!fixedBase)
    throw new Error(
      'Cannot establish the reviewed fixed-content translation baseline.',
    )
  const candidates = new Set([
    ...fixedSources(fixedBase),
    ...fixedSources(headSha),
  ])
  const pendingFixed = [...candidates].filter(
    (path) =>
      readSourceFileAtCommit(fixedBase, path) !==
      readSourceFileAtCommit(headSha, path),
  )
  return { fixedBase, pendingFixed }
}

async function submit({ api, store, env }) {
  const task = resolveTranslationTask()
  if (!task) return
  if (!api.metaEnabled)
    throw new Error(
      'Missing Meta translation credential. No fallback permitted.',
    )
  const route = loadMetaRoute()
  const { repository, headSha } = task
  const checkout = mainSha()
  const groups = storyGroups(
    task.changedFiles.filter((path) => path.startsWith('src/content/stories/')),
    task.changedFiles.filter(
      (path) => !path.startsWith('src/content/stories/'),
    ),
  )
  if (!groups.length) return
  const base = task.baseSha ?? git('rev-parse', headSha + '^')
  git('merge-base', '--is-ancestor', base, headSha)
  await submitGroups(groups, prepare, dispatch)

  async function prepare(changedFiles) {
    let fixedBase = null
    if (changedFiles[0].startsWith('src/content/stories/')) {
      if (!storyNeedsTranslation(changedFiles[0], checkout)) return
    } else {
      const changes = await pendingFixedChanges(headSha, checkout)
      if (!changes?.pendingFixed.length) return
      fixedBase = changes.fixedBase
      changedFiles = changes.pendingFixed
    }
    const storyBases = {}
    const story = changedFiles[0]
    if (
      story.startsWith('src/content/stories/') &&
      readSourceFileAtCommit(headSha, story) !== null
    ) {
      const pending = new Map()
      for (const locale of TRANSLATED_LOCALES) {
        const text = readSourceFileAtCommit(
          headSha,
          story.replace('/stories/', '/stories/' + locale + '/'),
        )
        if (text) pending.set(locale, storyParts(text).fields.sourceHash)
      }
      for (const sha of [
        headSha,
        base,
        ...git('log', '-n', '80', '--format=%H', headSha, '--', story).split(
          '\n',
        ),
      ]) {
        if (!pending.size) break
        const source = readSourceFileAtCommit(sha, story)
        if (!source) continue
        const hash = 'sha256:' + hashSourceText(source)
        for (const [locale, want] of pending)
          if (hash === want) {
            storyBases[locale] = sha
            pending.delete(locale)
          }
      }
    }
    const contract = createTranslationSourceContract({
      repository,
      sourceCommit: headSha,
      changedFiles,
      readSourceFile: (path) => readSourceFileAtCommit(headSha, path),
      nonce: Buffer.from(headSha.slice(0, 32), 'hex').toString('base64url'),
    })
    const plan = {
      deltaVersion: 1,
      storyBases,
      repository,
      base,
      sourceVersions: contract.sources.map(({ path }) =>
        git('log', '-1', '--format=%H', headSha, '--', path),
      ),
      fixedBase,
      head: headSha,
      paths: contract.sources.map(({ path }) => path),
      fixedHash: changedFiles.some(
        (path) => !path.startsWith('src/content/stories/'),
      )
        ? fixedHash(headSha)
        : null,
      route,
      marker: formatTranslationSourceMarker(contract, {
        secret: env.PORTAL_TRANSLATION_CONTRACT_SECRET,
      }),
    }
    if (
      !isCurrent(plan, contract) ||
      (await legacyOwnsSource(
        api,
        contract,
        env.PORTAL_TRANSLATION_CONTRACT_SECRET,
      ))
    )
      return
    const tasks = await buildTasks(plan)
    const input = batchRequests(plan, tasks)
    const key = workKey(plan, contract)
    const approval = signBatchReceipt(
      { plan },
      env.PORTAL_TRANSLATION_CONTRACT_SECRET,
    )
    return { key, plan, approval, input }
  }
  async function dispatch({ key, plan, approval, input }) {
    let current = await store.read(key)
    if (!current)
      current = await store.write(key, {
        plan,
        approval,
        phases: {},
        acceptedAt: new Date().toISOString(),
      })
    if (
      current &&
      input &&
      current.state.approval === approval &&
      !current.state.disposition
    )
      await dispatchPhase({
        api,
        store,
        current,
        key,
        phase: 'translation',
        input,
      })
  }
}

function publicationFiles(files, commit) {
  return new Map(
    [...files].filter(
      ([path, content]) => readSourceFileAtCommit(commit, path) !== content,
    ),
  )
}

function fileHashes(files) {
  return [...files].map(([path, value]) => [
    path,
    value === null ? null : hashPublishedFile(value),
  ])
}

export async function publish({ api, env, key, plan, state, files }) {
  const branch = BATCH_BRANCH + key
  const found = await (
    await api.github(
      '/pulls?state=all&base=main&head=' +
        encodeURIComponent(api.repo.split('/')[0] + ':' + branch),
    )
  ).json()
  if (found.length) return
  const { parent: commit, hashes, proof } = state.publication
  const outstanding = publicationFiles(files, commit)
  const secret = env.PORTAL_TRANSLATION_CONTRACT_SECRET
  if (
    proof !== signBatchReceipt({ key, parent: commit, hashes }, secret) ||
    JSON.stringify(hashes) !== JSON.stringify(fileHashes(outstanding))
  ) {
    throw new Error(
      'The translation publication does not match its signed intent.',
    )
  }
  const envGit = { ...process.env, GIT_TERMINAL_PROMPT: '0' }
  const run = (args, input) =>
    execFileSync('git', args, {
      env: envGit,
      input,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim()
  const temp = mkdtempSync(join(tmpdir(), 'portal-translation-'))
  let head
  try {
    envGit.GIT_INDEX_FILE = join(temp, 'index')
    run(['read-tree', commit])
    for (const [path, value] of outstanding) {
      if (value === null) run(['update-index', '--force-remove', '--', path])
      else {
        const object = run(['hash-object', '-w', '--stdin'], value)
        run(['update-index', '--add', '--cacheinfo', '100644', object, path])
      }
    }
    const tree = run(['write-tree'])
    const ref = 'refs/heads/' + branch
    const remote = run(['ls-remote', 'origin', ref]).split('\t')[0]
    if (remote) {
      run(['fetch', '--no-tags', 'origin', ref])
      if (
        run(['rev-parse', remote + '^']) !== commit ||
        run(['rev-parse', remote + '^{tree}']) !== tree
      )
        throw new Error(
          'Existing translation branch has another tree; refusing to overwrite it.',
        )
      head = remote
    } else {
      head = run([
        '-c',
        'user.name=Portal Translation Bot',
        '-c',
        'user.email=translation@acecore.net',
        'commit-tree',
        tree,
        '-p',
        commit,
        '-m',
        'Portalの日本語更新を8言語へ反映',
      ])
      run(['push', 'origin', head + ':' + ref])
    }
  } finally {
    rmSync(temp, { recursive: true })
  }
  const signed = signBatchReceipt(
    {
      repository: api.repo,
      source: plan.head,
      base: plan.base,
      fixedHash: plan.fixedHash,
      key,
      head,
      route: plan.route,
      phases: isMetaRoute(plan.route)
        ? Object.fromEntries(
            Object.entries(state.phases).map(([phase, op]) => [
              phase,
              {
                inputHash: op.inputHash,
                count: Object.keys(op.entries).length,
              },
            ]),
          )
        : state.phases,
      files: hashes,
    },
    env.PORTAL_TRANSLATION_CONTRACT_SECRET,
  )
  const body = [
    isMetaRoute(plan.route)
      ? 'Meta Model APIで差分翻訳と校閲を行いました。'
      : 'OpenAI Batchで翻訳と校閲を行いました。',
    '',
    'translation-source-sha:' + plan.head,
    plan.marker,
    signed,
  ].join('\n')
  await api.github('/pulls', {
    method: 'POST',
    body: {
      title: isMetaRoute(plan.route) ? META_TITLE : BATCH_TITLE,
      body,
      head: branch,
      base: 'main',
      draft: true,
    },
  })
}

async function collectOne({ api, store, env, key, retry, recovery }) {
  let current = await store.read(key)
  if (!current) return
  if (current.state.disposition) return store.removeArchived(key)
  const contract = assertPlan(current.state, key, env, api.repo)
  const { plan } = current.state
  if (isMetaRoute(plan.route) && !api.metaEnabled)
    throw new Error('Missing Meta translation credential.')
  const finish = (disposition) => store.finish(key, current, disposition)
  if (!isCurrent(plan, contract)) return finish('stale')
  // A reviewed translation may already have landed via a separate PR.
  if (plan.paths.every((path) => path.startsWith('src/content/stories/'))) {
    const checkout = mainSha()
    if (!plan.paths.some((path) => storyNeedsTranslation(path, checkout)))
      return finish('already-translated')
  }
  if (
    await legacyOwnsSource(
      api,
      contract,
      env.PORTAL_TRANSLATION_CONTRACT_SECRET,
    )
  )
    return finish('legacy-owned')
  if (Date.now() - Date.parse(current.state.acceptedAt) > 5 * 86400_000) {
    await finish('needs-attention')
    throw new Error('Translation exceeded the collection window.')
  }
  const tasks = await buildTasks(plan)
  if (
    plan.deltaVersion === 1 &&
    tasks.some(
      (t) =>
        t.target &&
        readSourceFileAtCommit(mainSha(), t.target) !==
          readSourceFileAtCommit(plan.head, t.target),
    )
  )
    return finish('stale')
  const translationInput = batchRequests(plan, tasks)
  if (recovery) {
    const op = current.state.phases.translation
    if (!translationInput || !op?.fileId || op.id || op.recoveryAttempted)
      throw new Error('Not eligible for rejected Batch recovery.')
    return dispatchPhase({
      api,
      store,
      key,
      current,
      phase: 'translation',
      input: translationInput,
      confirmedRejection: true,
    })
  }
  let translated = {}
  if (translationInput) {
    const result =
      plan.deltaVersion === 1
        ? await collectDelta({
            api,
            store,
            key,
            current,
            plan,
            tasks,
            retry,
            dispatchPhase,
            phaseOutput,
          })
        : await completePhase({
            api,
            store,
            key,
            current,
            phase: 'translation',
            input: translationInput,
            tasks,
            route: plan.route,
            retry,
          })
    if (!result) return
    current = result.current
    translated = result.output
  }
  const parent = current.state.publication?.parent ?? mainSha()
  const previous = plan.fixedHash
    ? readSourceFileAtCommit(parent, MODULE)
    : null
  const baseline = previous ? await loadFixedTranslations(previous) : null
  const { fixed, stories } = translatedChanges(tasks, translated, baseline)
  const files = await prepareStoryFiles(stories, current.state.publication)
  if (plan.fixedHash) {
    files.set(
      MODULE,
      await writeFixedTranslations(previous, fixed, plan.fixedHash),
    )
  }
  if (translationInput && plan.deltaVersion !== 1) {
    const input = batchRequests(plan, tasks, translated)
    const result = await completePhase({
      api,
      store,
      key,
      current,
      phase: 'review',
      input,
      tasks,
      route: plan.route,
      retry,
    })
    if (!result) return
    current = result.current
    const reviews = result.output
    if (Object.values(reviews).some(({ verdict }) => verdict !== 'pass'))
      return finish('rejected')
  }
  const remote = await (await api.github('/git/ref/heads/main')).json()
  if (remote.object?.sha !== mainSha()) return
  if (
    await legacyOwnsSource(
      api,
      contract,
      env.PORTAL_TRANSLATION_CONTRACT_SECRET,
    )
  )
    return finish('legacy-owned')
  if (!current.state.publication) {
    const hashes = fileHashes(publicationFiles(files, parent))
    if (!hashes.length) return finish('complete')
    const proof = signBatchReceipt(
      { key, parent, hashes },
      env.PORTAL_TRANSLATION_CONTRACT_SECRET,
    )
    current = await store.write(
      key,
      {
        ...current.state,
        publication: { parent, hashes, proof, storyFormat: 1 },
      },
      current.sha,
    )
    if (!current) return
  }
  await publish({ api, env, key, plan, state: current.state, files })
  await finish('complete')
}

export async function run(command, env = process.env) {
  const api = createTranslationClients(env)
  const store = journalStore(api)
  await store.ensure()
  if (command === 'submit') return submit({ api, store, env })
  if (command === 'collect') {
    const retry = env.PORTAL_TRANSLATION_RETRY_KEY || null
    const recovery = env.PORTAL_CONFIRMED_REJECTION_KEY || null
    if (
      recovery &&
      (env.GITHUB_EVENT_NAME !== 'workflow_dispatch' ||
        retry ||
        !hashPattern.test(recovery))
    )
      throw new Error('Invalid rejection recovery request.')
    if (retry && !hashPattern.test(retry))
      throw new Error('Invalid manual retry key.')
    let failed = 0
    for (const key of recovery
      ? [recovery]
      : retry
        ? [retry]
        : await store.keys()) {
      try {
        await collectOne({ api, store, env, key, retry, recovery })
      } catch (error) {
        failed += 1
        console.error(key.slice(0, 12) + ': ' + error.message)
      }
    }
    if (failed) throw new Error('Some translation jobs need review.')
    return
  }
  throw new Error('Unknown Portal Batch command.')
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await run(process.argv[2])
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
