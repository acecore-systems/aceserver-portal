import assert from 'node:assert/strict'
import test from 'node:test'
import {
  checkDeployment,
  readLocalConfig,
  verifyDeployment,
  verifyLocalConfig,
} from './check-deployment.mjs'

const config = readLocalConfig()
function fixture(id = 'current', source = 'wrangler') {
  const buckets = config.r2_buckets.map(({ binding, bucket_name }) => ({
    name: binding,
    type: 'r2_bucket',
    bucket_name,
  }))
  const generations = buckets
    .map(
      ({ bucket_name }) =>
        'mc-map-' +
        bucket_name.slice('acecore-dynmap-'.length) +
        '.acecore.net=fixture_01',
    )
    .join(',')
  return {
    id,
    metadata: { source },
    resources: {
      script_runtime: {
        compatibility_date: config.compatibility_date,
        compatibility_flags: [],
      },
      bindings: [
        ...buckets,
        {
          name: 'DYNMAP_WORLD_BUNDLE_GENERATIONS',
          type: 'plain_text',
          text: generations,
        },
      ],
    },
  }
}

test('keeps runtime generations outside git and retains the seven active map buckets', () => {
  assert.equal(config.r2_buckets.length, 7)
  const names = config.r2_buckets.map((entry) => entry.binding)
  assert(!names.includes('SEASON_A_BUCKET'))
  assert(names.includes('SEASON_A_C_BUCKET'))
  verifyLocalConfig(config)
  assert.throws(
    () => verifyLocalConfig({ ...config, keep_vars: false }),
    /keep_vars/u,
  )
  assert.throws(
    () =>
      verifyLocalConfig({
        ...config,
        vars: { DYNMAP_WORLD_BUNDLE_GENERATIONS: '' },
      }),
    /keep_vars/u,
  )
  assert.throws(
    () =>
      verifyLocalConfig({ ...config, r2_buckets: config.r2_buckets.slice(1) }),
    /R2/u,
  )
})

test('flags the API update that blocks a strict build and accepts an equivalent Wrangler candidate', () => {
  const active = fixture('current', 'api')
  assert.throws(() => verifyDeployment(config, active), /Wrangler/u)
  assert.throws(
    () => verifyDeployment(config, active, fixture('next', 'api')),
    /Wrangler/u,
  )
  assert.throws(() => verifyDeployment(config, active, fixture()), /識別子/u)
  verifyDeployment(config, active, fixture('next'))
  verifyDeployment(config, fixture())
})

test('rejects missing, renamed or swapped R2 bindings and compatibility drift', () => {
  for (const change of [
    (r) => r.bindings.shift(),
    (r) => {
      r.bindings[0].name = 'UNKNOWN'
    },
    (r) => {
      r.bindings[0].bucket_name = r.bindings[1].bucket_name
    },
    (r) => {
      r.bindings[1].jurisdiction = 'eu'
    },
    (r) => {
      r.script_runtime.compatibility_date = '2026-01-01'
    },
    (r) => {
      r.script_runtime.compatibility_flags = ['nodejs_compat']
    },
  ]) {
    const candidate = fixture('next')
    change(candidate.resources)
    assert.throws(
      () => verifyDeployment(config, fixture(), candidate),
      /R2|互換/u,
    )
  }
})

test('checks the live service and rejects partial or concurrent deployments', async () => {
  const id = '00000000-0000-4000-8000-000000000001'
  const candidateId = '00000000-0000-4000-8000-000000000002'
  const active = fixture(id)
  active.resources.script = { etag: 'example' }
  const candidate = fixture(candidateId)
  candidate.resources.script = { etag: 'new-version' }
  candidate.resources.bindings.reverse()
  const script = {
    id: config.name,
    etag: 'example',
    last_deployed_from: 'wrangler',
  }
  const current = {
    id: 'deployment',
    versions: [{ version_id: id, percentage: 100 }],
  }
  let latest = id
  const read = (next = current) => {
    let requests = 0
    return async (path) => {
      switch (path) {
        case 'services/' + config.name:
          return { id: config.name, default_environment: { script } }
        case 'scripts/' + config.name + '/deployments':
          return { deployments: [requests++ === 0 ? current : next] }
        case 'scripts/' + config.name + '/versions?per_page=5':
          return { items: [{ id: latest }] }
        case 'scripts/' + config.name + '/versions/' + id:
          return active
        case 'scripts/' + config.name + '/versions/' + candidateId:
          return candidate
        default:
          throw new Error('unexpected endpoint')
      }
    }
  }
  await checkDeployment(config, read())
  await assert.rejects(
    checkDeployment(config, read({ ...current, id: 'new' })),
    /版が変わり/u,
  )
  await assert.rejects(
    checkDeployment(
      config,
      read({ ...current, versions: [{ version_id: id, percentage: 50 }] }),
    ),
    /単一版/u,
  )
  script.last_deployed_from = 'api'
  await assert.rejects(checkDeployment(config, read()), /Wrangler/u)
  active.metadata.source = 'api'
  latest = candidateId
  script.etag = candidate.resources.script.etag
  await assert.rejects(
    checkDeployment(config, read(), candidateId),
    /Wrangler/u,
  )
  script.last_deployed_from = 'wrangler'
  await assert.rejects(checkDeployment(config, read()), /サービス/u)
  const checked = await checkDeployment(config, read(), candidateId)
  assert.equal(checked.active.id, id)
  assert.equal(checked.candidate.id, candidateId)
  latest = '00000000-0000-4000-8000-000000000003'
  await assert.rejects(
    checkDeployment(config, read(), candidateId),
    /サービス/u,
  )
  latest = candidateId
  script.etag = 'stale'
  await assert.rejects(
    checkDeployment(config, read(), candidateId),
    /サービス/u,
  )
})

test('requires exactly one generation per host and never prints values on mismatch', () => {
  for (const update of [
    (text) => text.replace('fixture_01', 'fixture_02'),
    (text) => text.replace('fixture_01', 'bad'),
    (text) => text.replace('mc-map-sigen.', 'mc-map-main.'),
    (text) => text.split(',').slice(1).join(','),
    (text) => text.replace('fixture_01', 'fixture_01=two'),
  ]) {
    const v = fixture('next')
    const item = v.resources.bindings.at(-1)
    item.text = update(item.text)
    assert.throws(
      () => verifyDeployment(config, fixture(), v),
      (e) => /世代/u.test(e.message) && !e.message.includes('fixture'),
    )
  }
})
