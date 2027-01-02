// Operator-only readback. The automatic build and PR tests must never need a token.
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { unstable_readConfig } from 'wrangler'

const worker = 'aceserver-dynmap-r2-cache'
const variable = 'DYNMAP_WORLD_BUNDLE_GENERATIONS'
const idPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/u
const targets = [
  'main',
  'sigen',
  'rpg',
  'lobby',
  'rpg-sub',
  'season-a',
  'season-a-c',
  'event',
]
const buckets = new Map(
  targets.map((name) => [
    name.toUpperCase().replaceAll('-', '_') + '_BUCKET',
    'acecore-dynmap-' + name,
  ]),
)

export function verifyLocalConfig(config) {
  if (
    config.name !== worker ||
    config.keep_vars !== true ||
    Object.hasOwn(config.vars ?? {}, variable)
  ) {
    throw new Error(
      '地図用Workerの名前、keep_vars、実行時変数の管理先を確認してください',
    )
  }
  if (
    config.r2_buckets.length !== buckets.size ||
    [...buckets].some(
      ([binding, name]) =>
        !config.r2_buckets.some(
          (item) => item.binding === binding && item.bucket_name === name,
        ),
    )
  ) {
    throw new Error('地図用のR2バケットが想定と一致しません')
  }
}

export function readLocalConfig() {
  const config = unstable_readConfig(
    {
      config: fileURLToPath(new URL('./wrangler.jsonc', import.meta.url)),
    },
    { hideWarnings: true },
  )
  verifyLocalConfig(config)
  return config
}

function verifyVersion(config, version) {
  const { bindings, script_runtime: runtime } = version.resources
  if (
    runtime.compatibility_date !== config.compatibility_date ||
    JSON.stringify(runtime.compatibility_flags ?? []) !==
      JSON.stringify(config.compatibility_flags ?? [])
  ) {
    throw new Error('互換日または互換フラグが配備設定と異なります')
  }
  if (
    bindings.length !== buckets.size + 1 ||
    [...buckets].some(
      ([binding, name]) =>
        !bindings.some(
          (item) =>
            item.type === 'r2_bucket' &&
            item.name === binding &&
            item.bucket_name === name,
        ),
    )
  ) {
    throw new Error('稼働に必要な8個のR2接続または変数の構成が異なります')
  }
  const raw = bindings.find(
    (item) => item.type === 'plain_text' && item.name === variable,
  )?.text
  const entries = raw?.split(',').map((entry) => entry.trim()) ?? []
  if (
    entries.length !== targets.length ||
    targets.some(
      (name) =>
        !entries.some((entry) => {
          const [host, generation, ...extra] = entry.split('=')
          return (
            host === 'mc-map-' + name + '.acecore.net' &&
            !extra.length &&
            /^[A-Za-z0-9_-]{8,48}$/u.test(generation ?? '')
          )
        }),
    )
  ) {
    throw new Error(
      '8ホストのワールド世代指定に欠落、重複または形式違反があります',
    )
  }
  return raw
}

export function verifyDeployment(config, active, candidate) {
  verifyLocalConfig(config)
  const generations = verifyVersion(config, active)
  if (candidate) {
    if (candidate.id === active.id)
      throw new Error('候補版と本番版の識別子が同じです')
    if (verifyVersion(config, candidate) !== generations)
      throw new Error('候補版のワールド世代が異なります')
    const sorted = (v) =>
      v.resources.bindings.toSorted((a, b) => a.name.localeCompare(b.name))
    if (!isDeepStrictEqual(sorted(active), sorted(candidate)))
      throw new Error('候補版のR2接続または変数の設定が異なります')
  }
  if ((candidate ?? active).metadata.source !== 'wrangler') {
    throw new Error(
      'Wrangler以外の更新を検出しました。自動配備前に docs/dynmap-worker-bundles.md の手順で照合してください',
    )
  }
}

async function main() {
  const [, , candidateId] = process.argv
  if (
    process.argv.length > 3 ||
    (candidateId !== undefined && !idPattern.test(candidateId))
  )
    throw new Error('候補版のUUIDを1つだけ指定してください')
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } =
    process.env
  if (!/^[a-f0-9]{32}$/u.test(account ?? '') || !token)
    throw new Error('Cloudflareの読み取り用認証が必要です')
  const config = readLocalConfig()
  async function get(path) {
    const response = await fetch(
      'https://api.cloudflare.com/client/v4/accounts/' +
        account +
        '/workers/' +
        path,
      {
        method: 'GET',
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
        headers: { Authorization: 'Bearer ' + token },
      },
    )
    if (!response.ok)
      throw new Error(
        'Cloudflare読み取りに失敗しました HTTP ' + response.status,
      )
    const result = await response.json()
    if (!result.success || !result.result)
      throw new Error('Cloudflareの応答を確認できません')
    return result.result
  }
  const { active, candidate } = await checkDeployment(config, get, candidateId)
  console.log('地図用Workerの確認に成功', {
    active: active.id,
    candidate: candidate?.id,
    buckets: buckets.size,
    hosts: targets.length,
  })
}

export async function checkDeployment(config, get, candidateId) {
  const scripts = 'scripts/' + worker
  async function deployed() {
    const latest = (await get(scripts + '/deployments')).deployments[0]
    if (
      !latest?.id ||
      latest.versions?.length !== 1 ||
      latest.versions[0].percentage !== 100 ||
      !idPattern.test(latest.versions[0].version_id)
    )
      throw new Error('本番が単一版100%ではありません')
    return latest
  }
  const before = await deployed()
  const activeId = before.versions[0].version_id
  const active = await get(scripts + '/versions/' + activeId)
  const candidate = candidateId
    ? await get(scripts + '/versions/' + candidateId)
    : undefined
  const service = await get('services/' + worker)
  const script = service.default_environment?.script
  // A versions upload advances the service's script before traffic moves.
  // Only deployments determine which version is serving requests.
  const expected = candidate ?? active
  const latest = (await get(scripts + '/versions?per_page=5')).items?.[0]
  if (
    service.id !== worker ||
    script?.id !== worker ||
    latest?.id !== expected.id ||
    !script.etag ||
    script.etag !== expected.resources.script.etag
  )
    throw new Error('サービスの最新登録版が照合対象と一致しません')
  const after = await deployed()
  if (
    active.id !== activeId ||
    candidate?.id !== candidateId ||
    after.id !== before.id ||
    after.versions[0].version_id !== activeId
  )
    throw new Error('照合対象の版が変わりました')
  verifyDeployment(config, active, candidate)
  if (script.last_deployed_from !== 'wrangler')
    throw new Error('最新登録版の更新元がWranglerではありません')
  return { active, candidate }
}

if (import.meta.main) await main()
