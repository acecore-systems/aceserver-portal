import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after } from 'node:test'

import {
  buildPortalVectorCorpus,
  chunkPortalSearchDocument,
  extractPortalSearchDocument,
  PORTAL_EMBEDDING_DIMENSIONS,
  PORTAL_EMBEDDING_MODEL,
  PORTAL_MAX_CORPUS_BYTES,
  preparePortalCorpusOutput,
} from '../scripts/build-portal-vector-corpus.mjs'
import {
  extractEmbeddingData,
  probeVoyageDocument,
  PRODUCTION_INDEX_NAME,
  syncPortalVectorize,
  validatePortalCorpus,
  validateDeletePlan,
  validateReconciliation,
  reconciliationPlanHash,
  validatePlanApproval,
} from '../scripts/sync-portal-vectorize.mjs'
import {
  assertDeployedPortalBuild,
  parsePortalBuildMetadata,
} from '../scripts/wait-for-portal-deployment.mjs'

const createHtml = ({ title, description, canonical = '' }) => `<!doctype html>
<html lang="ja">
  <head>
    <title>${title} | エースサーバー</title>
    <meta name="description" content="${description}">
    ${canonical ? `<link rel="canonical" href="${canonical}">` : ''}
  </head>
  <body>
    <nav>検索対象に含めないナビゲーション</nav>
    <main>
      <h1>${title}</h1>
      <p>${description}</p>
      <h2>詳しい案内</h2>
      <p>${description} 公開ページに掲載している情報をアルファくんの案内根拠として利用します。</p>
    </main>
    <footer>検索対象に含めないフッター</footer>
  </body>
</html>`

const TEST_EMBEDDING = Array.from(
  { length: PORTAL_EMBEDDING_DIMENSIONS },
  () => 0.01,
)
const temporaryRoots = []

after(async () => {
  await Promise.all(
    temporaryRoots.map((directory) =>
      rm(directory, { force: true, recursive: true }),
    ),
  )
})

test('sync tooling does not load the HTML corpus builder', async () => {
  const source = await readFile(
    new URL('../scripts/sync-portal-vectorize.mjs', import.meta.url),
    'utf8',
  )

  assert.doesNotMatch(source, /build-portal-vector-corpus/u)
  assert.match(source, /portal-vectorize-config/u)
})

test('keeps the sync workflow production-only with explicit safety gates', async () => {
  const workflow = await readFile(
    new URL('../.github/workflows/sync-portal-vectorize.yml', import.meta.url),
    'utf8',
  )
  const wrangler = await readFile(
    new URL('../wrangler.jsonc', import.meta.url),
    'utf8',
  )

  assert.doesNotMatch(
    workflow,
    /sync-preview|cloudflare-portal-search-preview|bge-m3-1024-preview/u,
  )
  assert.match(
    wrangler,
    /"binding": "ACECORE_SEARCH_INDEX",\s+"index_name": "acecore-net-search-voyage-4-lite-1024-production-v2"/u,
  )
  assert.match(workflow, /cloudflare-portal-search-production/u)
  assert.match(workflow, new RegExp(PRODUCTION_INDEX_NAME, 'u'))
  assert.match(workflow, /--confirm-production "\$index"/u)
  assert.doesNotMatch(workflow, /--allow-large-delete|allow_large_delete/u)
  assert.match(
    workflow,
    /vars\.ACESERVER_PORTAL_VECTORIZE_SYNC_ENABLED == 'true'/u,
  )
  assert.match(
    wrangler,
    new RegExp(
      `"binding": "PORTAL_SEARCH_INDEX",[^}]*"index_name": "aceserver-portal-search-voyage-4-lite-1024-production-v1"`,
      'u',
    ),
  )
  assert.equal(
    wrangler.split(
      `"index_name": "aceserver-portal-search-voyage-4-lite-1024-production-v1"`,
    ).length - 1,
    1,
  )
})

test('Voyage候補は専用キーと照合済みplanを維持して文書を同期する', async () => {
  const corpus = createPortalCorpus()
  const corpusFile = await writeCorpus(corpus)
  const indexName = 'aceserver-portal-search-voyage-4-lite-1024-production-v1'
  const current = corpus.chunks.slice(0, -1).map(({ id }) => id)
  const options = {
    accountId: 'account',
    apiToken: 'token',
    indexName,
    productionConfirmation: indexName,
    corpusFile,
    waitForMutations: false,
    logger: { log() {} },
  }
  await assert.rejects(
    syncPortalVectorize({
      ...options,
      voyageApiKey: '',
      fetchImpl() {
        assert.fail('network must not run')
      },
    }),
    /VOYAGE_API_KEY/u,
  )
  let embeddings = 0
  const fetchImpl = async (input, init = {}) => {
    const url = String(input)
    if (url.endsWith(`/indexes/${indexName}`))
      return cloudflareResponse({
        name: indexName,
        config: { dimensions: 1024, metric: 'cosine' },
      })
    if (url.includes('/list?'))
      return cloudflareResponse({
        vectors: current.map((id) => ({ id })),
        count: current.length,
        totalCount: current.length,
        isTruncated: false,
      })
    if (url === 'https://ai.mongodb.com/v1/embeddings') {
      embeddings += 1
      assert.deepEqual(JSON.parse(init.body), {
        model: 'voyage-4-lite',
        input: [corpus.chunks.at(-1).text],
        input_type: 'document',
        output_dimension: 1024,
        output_dtype: 'float',
        truncation: false,
      })
      return Response.json({
        model: 'voyage-4-lite',
        data: [{ index: 0, embedding: TEST_EMBEDDING }],
      })
    }
    if (url.endsWith('/upsert')) {
      const row = JSON.parse((await init.body.get('vectors').text()).trim())
      assert.equal(row.namespace, 'ja')
      assert.deepEqual(row.metadata, {
        ...corpus.chunks.at(-1).metadata,
        content: corpus.chunks.at(-1).text,
      })
      return cloudflareResponse({ mutationId: 'test' })
    }
    throw Error('unexpected request')
  }
  const result = await syncPortalVectorize({
    ...options,
    voyageApiKey: 'test',
    fetchImpl,
  })
  assert.equal(result.upserted, 1)
  assert.equal(embeddings, 1)
})

test('Voyage同期flagと対象別approvalとreceiptを分離する', async () => {
  const workflow = await readFile(
    new URL('../.github/workflows/sync-portal-vectorize.yml', import.meta.url),
    'utf8',
  )
  assert.match(workflow, /PORTAL_VOYAGE_SYNC_ENABLED/)
  assert.match(workflow, /PORTAL_BGE_SYNC_ENABLED/)
  assert.match(workflow, /portal-vectorize-receipt-both/)
  assert.match(workflow, /portal-vectorize-receipt-voyage/)
  assert.match(workflow, /approved_plan_target/)
  assert.match(workflow, /VOYAGE_API_KEY: \$\{\{ secrets\.VOYAGE_API_KEY \}\}/)
})

test('Voyageの不正な文書応答では候補索引を変更しない', async () => {
  const corpus = createPortalCorpus()
  const corpusFile = await writeCorpus(corpus)
  const indexName = 'aceserver-portal-search-voyage-4-lite-1024-production-v1'
  const current = corpus.chunks.slice(0, -1).map(({ id }) => id)
  for (const payload of [
    { model: 'other', data: [{ index: 0, embedding: TEST_EMBEDDING }] },
    { model: 'voyage-4-lite', data: [] },
    { model: 'voyage-4-lite', data: [{ index: 1, embedding: TEST_EMBEDDING }] },
    { model: 'voyage-4-lite', data: [{ index: 0, embedding: [1] }] },
    {
      model: 'voyage-4-lite',
      data: [{ index: 0, embedding: [...TEST_EMBEDDING.slice(1), null] }],
    },
  ]) {
    let mutated = false
    const fetchImpl = async (input) => {
      const url = String(input)
      if (url.endsWith(`/indexes/${indexName}`))
        return cloudflareResponse({
          name: indexName,
          config: { dimensions: 1024, metric: 'cosine' },
        })
      if (url.includes('/list?'))
        return cloudflareResponse({
          vectors: current.map((id) => ({ id })),
          count: current.length,
          totalCount: current.length,
          isTruncated: false,
        })
      if (url === 'https://ai.mongodb.com/v1/embeddings')
        return Response.json(payload)
      mutated = true
      throw Error('unexpected mutation')
    }
    await assert.rejects(
      syncPortalVectorize({
        accountId: 'account',
        apiToken: 'token',
        indexName,
        productionConfirmation: indexName,
        corpusFile,
        voyageApiKey: 'test',
        fetchImpl,
        waitForMutations: false,
        logger: { log() {} },
      }),
    )
    assert.equal(mutated, false)
  }
})

test('extracts a public story from built portal HTML', () => {
  const html = createHtml({
    title: 'エースサーバーの物語',
    description:
      'エースサーバーで起きた出来事を、公開されている記録に基づいて紹介する読みものです。',
    canonical: 'https://asv.acecore.net/stories/server-story/',
  })
  const document = extractPortalSearchDocument(
    html,
    'C:/site/dist/stories/server-story/index.html',
    'C:/site/dist',
  )

  assert.equal(document.url, '/stories/server-story/')
  assert.equal(document.locale, 'ja')
  assert.equal(document.contentType, 'story')
  assert.equal(document.title, 'エースサーバーの物語')
  assert.doesNotMatch(
    document.blocks.map(({ text }) => text).join(' '),
    /ナビゲーション|フッター/u,
  )

  const chunks = chunkPortalSearchDocument(document)
  assert.ok(chunks.length >= 1)
  assert.match(chunks[0].id, /^v1-[0-9a-f]{48}$/u)
  assert.equal(chunks[0].metadata.url, '/stories/server-story/')
  assert.equal(chunks[0].metadata.contentType, 'story')
  assert.ok(chunks[0].text.length <= 1200)
})

test('keeps inline contributor names and activity details in corpus prose', () => {
  const html = `<!doctype html>
<html lang="ja">
  <main>
    <h1>協力者とロードマップ</h1>
    <p>新ロビーの公開会議で、<button data-person="枝豆"><span aria-hidden="true">枝</span><span class="history-person-label">edamameRex_java</span></button>が浮島を提案した。<button data-person="taiyaki5190"><span aria-hidden="true">T</span><span class="history-person-label">taiyaki5190</span><span>人物詳細を開く</span></button>が移動の難しさを指摘した。<button><span class="history-person-label">閉じる</span></button></p>
    <div hidden data-person-detail="example">
      <p>協力者の公開プロフィールには、当時の企画で果たした役割が記されています。</p>
    </div>
  </main>
</html>`
  const document = extractPortalSearchDocument(
    html,
    'C:/site/dist/contributors/index.html',
    'C:/site/dist',
  )

  assert.deepEqual(
    document.blocks.map(({ text }) => text),
    [
      '新ロビーの公開会議で、edamameRex_javaが浮島を提案した。taiyaki5190が移動の難しさを指摘した。',
      '協力者の公開プロフィールには、当時の企画で果たした役割が記されています。',
    ],
  )
})

test('adds the Japanese Aceserver alias only to embedding text', () => {
  const [chunk] = chunkPortalSearchDocument({
    url: '/about/',
    locale: 'ja',
    title: 'Aceserver guide',
    description: 'Aceserver community overview',
    contentType: 'page',
    blocks: [
      {
        heading: 'Aceserver guide',
        text: 'Aceserver community overview for new players.',
      },
    ],
  })

  assert.match(chunk.text, /Aceserver エースサーバー guide/u)
  assert.equal(chunk.metadata.title, 'Aceserver guide')
})

test('fits large portal corpora by shortening display excerpts only', () => {
  const text = '公開された協力記録。'.repeat(76)
  const excerpt = text.slice(0, 220)
  const chunk = {
    id: 'v1-' + '0'.repeat(48),
    text,
    metadata: {
      title: '協力者の記録',
      url: '/stories/aceserver-contributors/',
      excerpt,
    },
  }
  const small = { version: 'unchanged', chunks: [chunk] }
  assert.equal(preparePortalCorpusOutput(small).corpus, small)

  const chunkSize = Buffer.byteLength(JSON.stringify(chunk), 'utf8') + 1
  const corpus = {
    version: small.version,
    chunks: Array.from(
      { length: Math.ceil(PORTAL_MAX_CORPUS_BYTES / chunkSize) },
      (_, index) => ({
        ...chunk,
        id: `v1-${index.toString(16).padStart(48, '0')}`,
      }),
    ),
  }
  const { corpus: output, serializedCorpus } = preparePortalCorpusOutput(corpus)
  assert.ok(
    Buffer.byteLength(serializedCorpus, 'utf8') <= PORTAL_MAX_CORPUS_BYTES,
  )
  assert.deepEqual(JSON.parse(serializedCorpus), output)
  assert.deepEqual(
    output.chunks.map(({ id, text }) => ({ id, text })),
    corpus.chunks.map(({ id, text }) => ({ id, text })),
  )
  assert.equal(output.version, corpus.version)
  assert.equal(corpus.chunks[0].metadata.excerpt, excerpt)
  assert.deepEqual(output.chunks[0].metadata, {
    ...chunk.metadata,
    excerpt: `${excerpt.slice(0, 159)}…`,
  })
})

test('keeps the complete search text when 160-character excerpts still exceed the byte limit', () => {
  const text = 'エースサーバーの活動と協力の記録。'.repeat(50)
  const excerpt = text.slice(0, 220)
  const chunk = {
    id: 'v1-' + '0'.repeat(48),
    text,
    metadata: {
      title: '協力者の記録',
      url: '/stories/aceserver-contributors/',
      excerpt,
    },
  }
  const compactChunk = {
    ...chunk,
    metadata: { ...chunk.metadata, excerpt: `${excerpt.slice(0, 159)}…` },
  }
  const compactChunkBytes =
    Buffer.byteLength(JSON.stringify(compactChunk), 'utf8') + 1
  const corpus = {
    version: 'unchanged',
    chunks: Array.from(
      { length: Math.floor(PORTAL_MAX_CORPUS_BYTES / compactChunkBytes) + 1 },
      (_, index) => ({
        ...chunk,
        id: `v1-${index.toString(16).padStart(48, '0')}`,
      }),
    ),
  }
  const { corpus: output, serializedCorpus } = preparePortalCorpusOutput(corpus)

  assert.ok(
    Buffer.byteLength(serializedCorpus, 'utf8') <= PORTAL_MAX_CORPUS_BYTES,
  )
  assert.deepEqual(JSON.parse(serializedCorpus), output)
  assert.equal(output.version, corpus.version)
  assert.deepEqual(
    output.chunks.map((entry) => ({
      ...entry,
      metadata: { ...entry.metadata, excerpt },
    })),
    corpus.chunks,
  )
  const compactExcerpt = output.chunks[0].metadata.excerpt
  assert.ok(compactExcerpt.length < 160)
  assert.ok(compactExcerpt.length > 1)
  assert.equal(
    compactExcerpt,
    `${excerpt.slice(0, compactExcerpt.length - 1)}…`,
  )
})

test('excludes ignored and hidden descendants from portal content blocks', () => {
  const description =
    'エースサーバーの公開情報を案内するために十分な長さを持つページ本文です。'
  const html = `<!doctype html>
    <html lang="ja">
      <head>
        <title>公開ページ | エースサーバー</title>
        <meta name="description" content="${description}">
      </head>
      <body>
        <main>
          <h1>公開ページ</h1>
          <p>検索に使う公開本文です。<span aria-hidden="true">隠す語句</span><span data-pagefind-ignore>除外語句</span>利用者に必要な情報を十分な長さで案内します。</p>
          <p data-pagefind-ignore>この本文は検索対象に含めません。</p>
          <button>この操作文言は検索対象に含めません。</button>
        </main>
      </body>
    </html>`

  const document = extractPortalSearchDocument(
    html,
    'C:/site/dist/public/index.html',
    'C:/site/dist',
  )
  const texts = document.blocks.map(({ text }) => text).join(' ')

  assert.match(texts, /検索に使う公開本文/u)
  assert.doesNotMatch(texts, /隠す語句|除外語句|検索対象に含めません/u)
})

test('uses metadata copy for public iframe pages with sparse body text', () => {
  const description =
    'エースサーバーのメインワールドをブラウザで確認できる公開マップです。拠点、建築、地形を見ながら位置関係を把握できます。'
  const html = `<!doctype html>
    <html lang="ja">
      <head>
        <title>メインサーバーワールドマップ | エースサーバー</title>
        <meta name="description" content="${description}">
        <link rel="canonical" href="https://asv.acecore.net/world-map-main/">
      </head>
      <body>
        <main>
          <h1>メインサーバーワールドマップ</h1>
          <iframe title="メインサーバーワールドマップ"></iframe>
        </main>
      </body>
    </html>`

  const document = extractPortalSearchDocument(
    html,
    'C:/site/dist/world-map-main/index.html',
    'C:/site/dist',
  )

  assert.equal(document.url, '/world-map-main/')
  assert.equal(document.contentType, 'world-map')
  assert.deepEqual(document.blocks, [
    {
      heading: 'メインサーバーワールドマップ',
      text: description,
    },
  ])
})

test('excludes admin and noindex pages from the portal corpus', () => {
  const publicHtml = createHtml({
    title: '公開ページ',
    description:
      'エースサーバーの公開情報を案内するために十分な長さを持つページ本文です。',
  })
  const noIndexHtml = publicHtml.replace(
    '</head>',
    '<meta name="robots" content="noindex"></head>',
  )

  assert.equal(
    extractPortalSearchDocument(
      publicHtml,
      'C:/site/dist/admin/users/index.html',
      'C:/site/dist',
    ),
    null,
  )
  assert.equal(
    extractPortalSearchDocument(
      noIndexHtml,
      'C:/site/dist/private/index.html',
      'C:/site/dist',
    ),
    null,
  )
})

test('excludes translated mirrors from the canonical portal corpus', () => {
  const translatedHtml = createHtml({
    title: 'Aceserver stories',
    description:
      'Public stories from Aceserver are available here for international visitors.',
    canonical: 'https://asv.acecore.net/en/stories/',
  }).replace('<html lang="ja">', '<html lang="en">')

  assert.equal(
    extractPortalSearchDocument(
      translatedHtml,
      'C:/site/dist/en/stories/index.html',
      'C:/site/dist',
    ),
    null,
  )
})

test('builds a deterministic corpus for the complete public portal', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'portal-vector-corpus-'))

  try {
    for (let index = 0; index < 10; index += 1) {
      const pageDirectory = join(directory, `page-${index}`)
      await mkdir(pageDirectory, { recursive: true })
      await writeFile(
        join(pageDirectory, 'index.html'),
        createHtml({
          title: `公開ページ ${index}`,
          description: `エースサーバーの公開ページ${index}です。ワールド、動画、読みものなどportal全体の情報を検索できるようにするための説明です。`,
        }),
        'utf8',
      )
    }

    const first = await buildPortalVectorCorpus({
      distDir: directory,
      write: false,
    })
    const second = await buildPortalVectorCorpus({
      distDir: directory,
      write: false,
    })

    assert.equal(first.sourceCount, 10)
    assert.ok(first.vectorCount >= 10)
    assert.equal(first.version, second.version)
    assert.equal(first.embedding.model, PORTAL_EMBEDDING_MODEL)
    assert.equal(first.embedding.dimensions, PORTAL_EMBEDDING_DIMENSIONS)
    assert.equal(first.localeCounts.ja, first.vectorCount)
    validatePortalCorpus(first)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('fails the build when too few public portal pages are extracted', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'portal-vector-sparse-'))

  try {
    await assert.rejects(
      buildPortalVectorCorpus({
        distDir: directory,
        write: false,
      }),
      /at least 10 are required/u,
    )
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('rejects unsafe portal metadata before an index mutation', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'portal-vector-invalid-'))

  try {
    for (let index = 0; index < 10; index += 1) {
      const pageDirectory = join(directory, `page-${index}`)
      await mkdir(pageDirectory, { recursive: true })
      await writeFile(
        join(pageDirectory, 'index.html'),
        createHtml({
          title: `検証ページ ${index}`,
          description: `Vectorize同期前のmetadata検証に使う公開ページ${index}の十分な長さの本文です。`,
        }),
        'utf8',
      )
    }
    const corpus = await buildPortalVectorCorpus({
      distDir: directory,
      write: false,
    })
    corpus.chunks[0].metadata.url = 'https://example.com/private'

    assert.throws(() => validatePortalCorpus(corpus), /invalid chunk/u)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('rejects Vectorize metadata exceeding the UTF-8 byte limit with content', () => {
  const corpus = createPortalCorpus()
  const [chunk] = corpus.chunks
  chunk.metadata.extra = '文'.repeat(3000)
  chunk.text = '本'.repeat(600)

  assert.throws(
    () => validatePortalCorpus(corpus),
    /Vectorize metadata with content exceeds 10240 UTF-8 bytes/u,
  )
})

test('validates Workers AI embedding dimensions and shape', () => {
  const embedding = Array.from(
    { length: PORTAL_EMBEDDING_DIMENSIONS },
    () => 0.25,
  )

  assert.deepEqual(
    extractEmbeddingData(
      {
        data: [embedding],
        shape: [1, PORTAL_EMBEDDING_DIMENSIONS],
        pooling: 'cls',
      },
      1,
    ),
    [embedding],
  )
  assert.throws(
    () =>
      extractEmbeddingData(
        {
          data: [[0.25]],
        },
        1,
      ),
    /WorkersAiEmbeddingDimensionsError/u,
  )
})

test('limits portal Vectorize sync to managed indexes and safe deletions', async () => {
  const corpusFile = await writeCorpus(createPortalCorpus())

  await assert.doesNotReject(
    syncPortalVectorize({
      corpusFile,
      dryRun: true,
      indexName: PRODUCTION_INDEX_NAME,
      logger: silentLogger,
    }),
  )

  await assert.rejects(
    syncPortalVectorize({
      corpusFile,
      dryRun: true,
      indexName: 'untrusted-index',
      logger: silentLogger,
    }),
    /must be one of/u,
  )
  assert.throws(
    () =>
      validateDeletePlan({
        currentCount: 20,
        deleteCount: 5,
        allowLargeDelete: false,
      }),
    /--allow-large-delete/u,
  )
  assert.doesNotThrow(() =>
    validateDeletePlan({
      currentCount: 20,
      deleteCount: 5,
      allowLargeDelete: true,
    }),
  )
})

test('binds reviewed reconciliation to the exact index, corpus and both ID sets', () => {
  const plan = {
    indexName: PRODUCTION_INDEX_NAME,
    corpusVersion: 'a'.repeat(20),
    corpusSha256: 'c'.repeat(64),
    currentIds: new Set([managedId(1), managedId(2)]),
    expectedIds: new Set([managedId(3), managedId(4)]),
  }
  const hash = reconciliationPlanHash(plan)
  assert.equal(
    hash,
    reconciliationPlanHash({
      ...plan,
      currentIds: new Set([...plan.currentIds].reverse()),
      expectedIds: new Set([...plan.expectedIds].reverse()),
    }),
  )
  assert.equal(validatePlanApproval(null, hash), false)
  assert.equal(validatePlanApproval('', hash), false)
  assert.equal(validatePlanApproval(hash, hash), true)
  for (const changed of [
    { indexName: 'another-index' },
    { corpusVersion: 'b'.repeat(20) },
    { corpusSha256: 'd'.repeat(64) },
    { currentIds: new Set([managedId(5), managedId(2)]) },
    { expectedIds: new Set([managedId(3), managedId(5)]) },
  ]) {
    assert.throws(
      () =>
        validatePlanApproval(
          hash,
          reconciliationPlanHash({ ...plan, ...changed }),
        ),
      /does not match/u,
    )
  }
  for (const invalid of [true, 'approved', hash.toUpperCase()])
    assert.throws(() => validatePlanApproval(invalid, hash), /does not match/u)
})

test('rejects a stale reviewed plan before any embedding or mutation request', async () => {
  const corpus = createPortalCorpus()
  const corpusFile = await writeCorpus(corpus)
  const calls = []
  await assert.rejects(
    syncPortalVectorize({
      corpusFile,
      accountId: 'account',
      apiToken: 'token',
      indexName: PRODUCTION_INDEX_NAME,
      productionConfirmation: PRODUCTION_INDEX_NAME,
      approvedPlanSha256: 'a'.repeat(64),
      logger: silentLogger,
      fetchImpl: async (input, init = {}) => {
        calls.push(init.method || 'GET')
        if (String(input).includes('/list?'))
          return cloudflareResponse({
            vectors: corpus.chunks.map(({ id }) => ({ id })),
            count: corpus.chunks.length,
            totalCount: corpus.chunks.length,
            isTruncated: false,
          })
        return cloudflareResponse({
          name: PRODUCTION_INDEX_NAME,
          config: { dimensions: PORTAL_EMBEDDING_DIMENSIONS, metric: 'cosine' },
        })
      },
    }),
    /does not match/u,
  )
  assert.deepEqual(calls, ['GET', 'GET'])
})

test('does not create a missing index when a reviewed plan is supplied', async () => {
  const calls = []
  await assert.rejects(
    syncPortalVectorize({
      corpusFile: await writeCorpus(createPortalCorpus()),
      accountId: 'account',
      apiToken: 'token',
      indexName: PRODUCTION_INDEX_NAME,
      productionConfirmation: PRODUCTION_INDEX_NAME,
      approvedPlanSha256: 'a'.repeat(64),
      logger: silentLogger,
      fetchImpl: async (input, init = {}) => {
        calls.push(init.method || 'GET')
        return cloudflareResponse(null, 404)
      },
    }),
    /requires an existing index/u,
  )
  assert.deepEqual(calls, ['GET'])
})

test('allows a large replacement only with the matching reviewed plan', async () => {
  const corpus = createPortalCorpus()
  const corpusFile = await writeCorpus(corpus)
  const currentIds = new Set(corpus.chunks.map((_, i) => managedId(200 + i)))
  const expectedIds = new Set(corpus.chunks.map(({ id }) => id))
  const approved = reconciliationPlanHash({
    indexName: PRODUCTION_INDEX_NAME,
    corpusVersion: corpus.version,
    corpusSha256: createHash('sha256')
      .update(JSON.stringify(corpus))
      .digest('hex'),
    currentIds,
    expectedIds,
  })
  for (const approvedPlanSha256 of [null, approved]) {
    const writes = []
    const result = syncPortalVectorize({
      corpusFile,
      accountId: 'account',
      apiToken: 'token',
      indexName: PRODUCTION_INDEX_NAME,
      productionConfirmation: PRODUCTION_INDEX_NAME,
      approvedPlanSha256,
      waitForMutations: false,
      logger: silentLogger,
      fetchImpl: async (input, init = {}) => {
        const url = String(input)
        if (url.includes('/list?'))
          return cloudflareResponse({
            vectors: [...currentIds].map((id) => ({ id })),
            count: currentIds.size,
            totalCount: currentIds.size,
            isTruncated: false,
          })
        if (url.endsWith(`/vectorize/v2/indexes/${PRODUCTION_INDEX_NAME}`))
          return cloudflareResponse({
            name: PRODUCTION_INDEX_NAME,
            config: {
              dimensions: PORTAL_EMBEDDING_DIMENSIONS,
              metric: 'cosine',
            },
          })
        writes.push(url)
        if (url.endsWith('/ai/run/@cf/baai/bge-m3'))
          return cloudflareResponse({
            data: JSON.parse(init.body).text.map(() => TEST_EMBEDDING),
          })
        if (url.endsWith('/delete_by_ids'))
          assert.deepEqual(new Set(JSON.parse(init.body).ids), currentIds)
        return cloudflareResponse({ mutationId: 'mutation' })
      },
    })
    if (approvedPlanSha256 === null) {
      await assert.rejects(result, /Refusing to delete/u)
      assert.equal(writes.length, 0)
    } else {
      const value = await result
      assert.equal(value.deleted, currentIds.size)
      assert.equal(value.upserted, expectedIds.size)
      assert(writes.at(-1).endsWith('/delete_by_ids'))
      assert(
        writes.findIndex((url) => url.endsWith('/upsert')) <
          writes.findIndex((url) => url.endsWith('/delete_by_ids')),
      )
    }
  }
})

test('requires exact confirmation before mutating the production index', async () => {
  const corpusFile = await writeCorpus(createPortalCorpus())

  for (const indexName of [PRODUCTION_INDEX_NAME]) {
    await assert.rejects(
      syncPortalVectorize({
        accountId: 'account',
        apiToken: 'token',
        indexName,
        corpusFile,
        fetchImpl: async () => {
          throw new Error('Production confirmation must fail before fetch.')
        },
        logger: silentLogger,
      }),
      new RegExp(`--confirm-production ${indexName}`, 'u'),
    )
  }
})

test('requires exact Vectorize ID convergence', () => {
  const expectedIds = new Set([managedId(1), managedId(2)])

  assert.doesNotThrow(() =>
    validateReconciliation(
      expectedIds,
      new Set(expectedIds),
      PRODUCTION_INDEX_NAME,
    ),
  )
  assert.throws(
    () =>
      validateReconciliation(
        expectedIds,
        new Set([managedId(1), managedId(3)]),
        PRODUCTION_INDEX_NAME,
      ),
    /1 missing and 1 unexpected/u,
  )
})

test('syncs only the portal corpus delta', async () => {
  const corpus = createPortalCorpus()
  const corpusFile = await writeCorpus(corpus)
  const newChunk = corpus.chunks.at(-1)
  const staleId = managedId(99)
  const existingIds = [
    ...corpus.chunks.slice(0, -1).map(({ id }) => id),
    staleId,
  ]
  const calls = []
  let listCalls = 0

  const fetchImpl = async (input, init = {}) => {
    const url = String(input)
    calls.push({ url, method: init.method || 'GET' })

    if (url.endsWith(`/vectorize/v2/indexes/${PRODUCTION_INDEX_NAME}`)) {
      return cloudflareResponse({
        name: PRODUCTION_INDEX_NAME,
        config: {
          dimensions: PORTAL_EMBEDDING_DIMENSIONS,
          metric: 'cosine',
        },
      })
    }
    if (url.includes('/list?')) {
      listCalls += 1
      const listedIds =
        listCalls === 1 ? existingIds : corpus.chunks.map(({ id }) => id)
      return cloudflareResponse({
        vectors: listedIds.map((id) => ({ id })),
        count: listedIds.length,
        totalCount: listedIds.length,
        isTruncated: false,
      })
    }
    if (url.endsWith('/ai/run/@cf/baai/bge-m3')) {
      const requestBody = JSON.parse(init.body)
      assert.equal(
        new Headers(init.headers).get('Authorization'),
        'Bearer token',
      )
      assert.deepEqual(requestBody, {
        text: [newChunk.text],
        truncate_inputs: false,
      })
      return cloudflareResponse({
        data: [TEST_EMBEDDING],
        shape: [1, PORTAL_EMBEDDING_DIMENSIONS],
        pooling: 'cls',
      })
    }
    if (url.endsWith('/upsert')) {
      const ndjson = await init.body.get('vectors').text()
      const vector = JSON.parse(ndjson.trim())
      assert.equal(vector.id, newChunk.id)
      assert.equal(vector.values.length, PORTAL_EMBEDDING_DIMENSIONS)
      assert.deepEqual(vector.metadata, {
        ...newChunk.metadata,
        content: newChunk.text,
      })
      return cloudflareResponse({ mutationId: 'mutation-upsert' })
    }
    if (url.endsWith('/delete_by_ids')) {
      assert.deepEqual(JSON.parse(init.body), { ids: [staleId] })
      return cloudflareResponse({ mutationId: 'mutation-delete' })
    }
    if (url.endsWith('/info')) {
      return cloudflareResponse({
        processedUpToMutation: 'mutation-delete',
      })
    }
    if (url.endsWith('/query')) {
      assert.deepEqual(JSON.parse(init.body), {
        vector: TEST_EMBEDDING,
        namespace: 'ja',
        topK: 10,
        returnMetadata: 'none',
        returnValues: false,
      })
      return cloudflareResponse({
        matches: [{ id: newChunk.id, score: 1 }],
        count: 1,
      })
    }

    throw new Error(`Unexpected request: ${url}`)
  }

  const result = await syncPortalVectorize({
    accountId: 'account',
    apiToken: 'token',
    indexName: PRODUCTION_INDEX_NAME,
    productionConfirmation: PRODUCTION_INDEX_NAME,
    corpusFile,
    fetchImpl,
    logger: silentLogger,
  })

  assert.equal(result.upserted, 1)
  assert.equal(result.deleted, 1)
  assert.equal(result.mutationId, 'mutation-delete')
  assert.equal(result.verified, true)
  assert.equal(result.queryVerified, true)
  assert.equal(listCalls, 2)
  assert.equal(
    calls.filter(({ url }) => url.endsWith('/ai/run/@cf/baai/bge-m3')).length,
    1,
  )
})

test('enumerates and verifies every Vectorize list page', async () => {
  const corpus = createPortalCorpus()
  const corpusFile = await writeCorpus(corpus)
  let listCalls = 0

  const fetchImpl = async (input) => {
    const url = String(input)
    if (url.endsWith(`/vectorize/v2/indexes/${PRODUCTION_INDEX_NAME}`)) {
      return cloudflareResponse({
        config: {
          dimensions: PORTAL_EMBEDDING_DIMENSIONS,
          metric: 'cosine',
        },
      })
    }
    if (url.includes('/list?')) {
      listCalls += 1
      const cursor = new URL(url).searchParams.get('cursor')
      if (listCalls === 1) {
        assert.equal(cursor, null)
        return cloudflareResponse({
          vectors: corpus.chunks.slice(0, 5).map(({ id }) => ({ id })),
          count: 5,
          totalCount: corpus.vectorCount,
          isTruncated: true,
          nextCursor: 'page-2',
        })
      }

      assert.equal(cursor, 'page-2')
      return cloudflareResponse({
        vectors: corpus.chunks.slice(5).map(({ id }) => ({ id })),
        count: corpus.vectorCount - 5,
        totalCount: corpus.vectorCount,
        isTruncated: false,
      })
    }
    throw new Error(`Unexpected request: ${url}`)
  }

  const result = await syncPortalVectorize({
    accountId: 'account',
    apiToken: 'token',
    indexName: PRODUCTION_INDEX_NAME,
    productionConfirmation: PRODUCTION_INDEX_NAME,
    corpusFile,
    fetchImpl,
    logger: silentLogger,
  })

  assert.equal(listCalls, 2)
  assert.equal(result.existing, corpus.vectorCount)
  assert.equal(result.upserted, 0)
  assert.equal(result.deleted, 0)
  assert.equal(result.verified, true)
  assert.equal(result.queryVerified, false)
})

test('rejects an inconsistent Vectorize list before mutation', async () => {
  const corpusFile = await writeCorpus(createPortalCorpus())
  let mutated = false

  const fetchImpl = async (input) => {
    const url = String(input)
    if (url.endsWith(`/vectorize/v2/indexes/${PRODUCTION_INDEX_NAME}`)) {
      return cloudflareResponse({
        config: {
          dimensions: PORTAL_EMBEDDING_DIMENSIONS,
          metric: 'cosine',
        },
      })
    }
    if (url.includes('/list?')) {
      return cloudflareResponse({
        vectors: [{ id: managedId(0) }],
        count: 1,
        totalCount: 2,
        isTruncated: false,
      })
    }
    mutated = true
    throw new Error(`Unexpected request: ${url}`)
  }

  await assert.rejects(
    syncPortalVectorize({
      accountId: 'account',
      apiToken: 'token',
      indexName: PRODUCTION_INDEX_NAME,
      productionConfirmation: PRODUCTION_INDEX_NAME,
      corpusFile,
      fetchImpl,
      logger: silentLogger,
    }),
    /invalid list response/u,
  )
  assert.equal(mutated, false)
})

test('requires the deployed commit and corpus version to match', async () => {
  const commit = 'a'.repeat(40)
  const corpusVersion = 'b'.repeat(20)
  const marker = JSON.stringify({
    commit: commit.toUpperCase(),
    searchCorpusVersion: corpusVersion.toUpperCase(),
  })

  assert.deepEqual(parsePortalBuildMetadata(marker), {
    commit,
    searchCorpusVersion: corpusVersion,
  })
  await assert.doesNotReject(
    assertDeployedPortalBuild(
      'https://asv.acecore.net/.well-known/aceserver-portal-build.json',
      commit,
      corpusVersion,
      {
        fetchImpl: async () =>
          new Response(marker, {
            headers: { 'Content-Type': 'application/json' },
          }),
        logger: { log() {} },
      },
    ),
  )
  await assert.rejects(
    assertDeployedPortalBuild(
      'https://asv.acecore.net/.well-known/aceserver-portal-build.json',
      'c'.repeat(40),
      corpusVersion,
      {
        fetchImpl: async () => Response.json(JSON.parse(marker)),
        logger: { log() {} },
      },
    ),
    /Production changed/u,
  )
})

function createPortalCorpus() {
  const chunks = Array.from({ length: 10 }, (_, index) => ({
    id: managedId(index),
    namespace: 'ja',
    text: `エースサーバー公開ページ${index}の検索本文`,
    metadata: {
      url: `/page-${index}/`,
      title: `公開ページ${index}`,
      section: `案内${index}`,
      excerpt: `公開ページ${index}の概要`,
      contentType: 'page',
      locale: 'ja',
    },
  }))

  return {
    schemaVersion: 1,
    version: 'a'.repeat(20),
    embedding: {
      model: PORTAL_EMBEDDING_MODEL,
      dimensions: PORTAL_EMBEDDING_DIMENSIONS,
      metric: 'cosine',
    },
    chunking: {
      targetCharacters: 850,
      maximumCharacters: 1200,
      overlapCharacters: 120,
    },
    sourceCount: chunks.length,
    vectorCount: chunks.length,
    localeCounts: { ja: chunks.length },
    chunks,
  }
}

function managedId(index) {
  return `v1-${index.toString(16).padStart(48, '0')}`
}

async function writeCorpus(corpus) {
  const root = await mkdtemp(join(tmpdir(), 'portal-vectorize-sync-'))
  temporaryRoots.push(root)
  const corpusFile = join(root, 'corpus.json')
  await writeFile(corpusFile, JSON.stringify(corpus), 'utf8')
  return corpusFile
}

function cloudflareResponse(result, status = 200) {
  return Response.json(
    {
      success: status >= 200 && status < 300,
      result,
      errors: [],
      messages: [],
    },
    { status },
  )
}

const silentLogger = { log() {} }

test('合成文書probeはwriterと同じVoyage契約を使い不正応答を拒否する', async () => {
  let request
  const fetchImpl = async (url, init) => {
    request = { url, body: JSON.parse(init.body), redirect: init.redirect }
    return Response.json({
      model: 'voyage-4-lite',
      data: [{ index: 0, embedding: Array(1024).fill(0.1) }],
    })
  }
  assert.deepEqual(
    await probeVoyageDocument({ voyageApiKey: 'synthetic', fetchImpl }),
    { model: 'voyage-4-lite', dimensions: 1024 },
  )
  assert.equal(request.url, 'https://ai.mongodb.com/v1/embeddings')
  assert.equal(request.redirect, 'error')
  assert.deepEqual(request.body, {
    model: 'voyage-4-lite',
    input: ['これは検索用の合成文書です。'],
    input_type: 'document',
    output_dimension: 1024,
    output_dtype: 'float',
    truncation: false,
  })
  await assert.rejects(
    probeVoyageDocument({ voyageApiKey: '', fetchImpl }),
    /VOYAGE_API_KEY/u,
  )
  for (const response of [
    { model: 'wrong', data: [{ index: 0, embedding: Array(1024).fill(0.1) }] },
    {
      model: 'voyage-4-lite',
      data: [{ index: 1, embedding: Array(1024).fill(0.1) }],
    },
    { model: 'voyage-4-lite', data: [{ index: 0, embedding: [0.1] }] },
    {
      model: 'voyage-4-lite',
      data: [{ index: 0, embedding: Array(1024).fill(null) }],
    },
  ])
    await assert.rejects(
      probeVoyageDocument({
        voyageApiKey: 'synthetic',
        fetchImpl: async () => Response.json(response),
      }),
    )
})

test('手動Voyage probeはmain限定で同期や索引変更を起動しない', async () => {
  const workflow = await readFile(
    new URL('../.github/workflows/sync-portal-vectorize.yml', import.meta.url),
    'utf8',
  )
  const sync = workflow.slice(
    workflow.indexOf('  sync-production:'),
    workflow.indexOf('  probe-voyage-document:'),
  )
  const probe = workflow.slice(workflow.indexOf('  probe-voyage-document:'))
  assert.match(workflow, /voyage_probe:[\s\S]*?type: boolean\s+default: false/u)
  assert.match(
    sync,
    /!\(github\.event_name == 'workflow_dispatch' && inputs\.voyage_probe == true\)/u,
  )
  assert.match(
    probe,
    /github\.ref == 'refs\/heads\/main'[\s\S]*?github\.event_name == 'workflow_dispatch'[\s\S]*?inputs\.voyage_probe == true/u,
  )
  assert.match(probe, /name: cloudflare-portal-search-production/u)
  assert.match(probe, /vars\.PORTAL_VOYAGE_SYNC_ENABLED/u)
  assert.match(probe, /secrets\.VOYAGE_API_KEY/u)
  assert.match(probe, /\$VOYAGE_ENABLED.*!=.*true/u)
  assert.match(probe, /\$\{VOYAGE_API_KEY:-\}/u)
  assert.doesNotMatch(
    probe,
    /CLOUDFLARE_API_TOKEN|sync-vectorize\.mjs|sync-portal-vectorize\.mjs/u,
  )
})
