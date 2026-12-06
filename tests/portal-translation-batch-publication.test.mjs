import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { publish } from '../scripts/openai-translation-batch.mjs'
import { hashSourceText } from '../scripts/translation-source-contract.mjs'
import {
  parseBatchReceipt,
  signBatchReceipt,
} from '../scripts/portal-batch-plan.mjs'

test('branch push後にmainが進んでも、署名済み親と差分から同じDraftを再開する', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'portal-batch-publication-'))
  const checkout = process.cwd()
  const git = (...args) =>
    execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
  const secret = 'fixture-only-00000000000000000000000000000000'
  const key = 'a'.repeat(64)
  const branch = 'automation/portal-translation/' + key
  try {
    process.chdir(temp)
    git('init', '--bare', 'remote.git')
    git('init', '-b', 'main', 'portal')
    process.chdir(join(temp, 'portal'))
    git('config', 'user.name', 'Synthetic Tester')
    git('config', 'user.email', 'synthetic@example.invalid')
    git('remote', 'add', 'origin', '../remote.git')
    writeFileSync('story.md', 'Before\n')
    git('add', 'story.md')
    git('commit', '-m', 'base')
    git('push', 'origin', 'main')
    const parent = git('rev-parse', 'HEAD')
    const files = new Map([['story.md', 'After\n']])
    const hashes = [['story.md', hashSourceText('After\n')]]
    const plan = {
      head: parent,
      base: parent,
      marker: 'synthetic',
      fixedHash: null,
      route: {},
    }
    const state = {
      phases: {},
      publication: {
        parent,
        hashes,
        proof: signBatchReceipt({ key, parent, hashes }, secret),
      },
    }
    let posts = 0
    const api = {
      repo: 'sample/portal',
      async github(_path, options) {
        if (!options) return Response.json([])
        posts += 1
        assert.equal(options.body.head, branch)
        if (posts === 1) throw new Error('lost PR create')
        const receipt = parseBatchReceipt(options.body.body, secret)
        assert.deepEqual(receipt.files, hashes)
        assert.equal(receipt.head, git('rev-parse', 'origin/' + branch))
        return Response.json({ number: 1 })
      },
    }
    const args = {
      api,
      env: { PORTAL_TRANSLATION_CONTRACT_SECRET: secret },
      key,
      plan,
      state,
      files,
    }
    await assert.rejects(publish(args), /lost PR create/)
    const originalHead = git('rev-parse', 'origin/' + branch)
    writeFileSync('unrelated.md', 'Later main edit\n')
    git('add', 'unrelated.md')
    git('commit', '-m', 'unrelated main update')
    git('push', 'origin', 'main')
    await publish(args)
    assert.equal(git('rev-parse', 'origin/' + branch), originalHead)
    assert.equal(posts, 2)
  } finally {
    process.chdir(checkout)
    rmSync(temp, { recursive: true })
  }
})
