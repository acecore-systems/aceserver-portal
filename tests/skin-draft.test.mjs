import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DRAFT_KEY,
  DRAFT_MAX_AGE,
  TICKET_MAX_AGE,
  skinDrafts,
} from '../src/lib/skin-draft.ts'
import { getSkinMakerUi } from '../src/data/skin-maker-ui.ts'
import { LOCALES } from '../src/i18n/config.ts'

const pixels = new Uint8Array(16384).fill(255)
const draft = {
  model: 'slim',
  pixels,
  uploaded: true,
  manuallyEdited: true,
}
const remix = {
  sourceId: '12345678-1234-4123-8123-123456789012',
  name: 'Fox',
  published: false,
}
function memory() {
  const data = new Map()
  let writes = 0
  return {
    data,
    get writes() {
      return writes
    },
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      writes++
      data.set(key, value)
    },
    removeItem: (key) => data.delete(key),
  }
}
const stored = (storage) => JSON.parse(storage.data.get(DRAFT_KEY))

test('a draft survives a round trip and unchanged content is not rewritten', () => {
  const storage = memory()
  const drafts = skinDrafts(storage, () => 1000)
  assert.equal(drafts.save({ ...draft, remix }), 'saved')
  assert.equal(drafts.save({ ...draft, remix }), 'unchanged')
  const next = skinDrafts(storage, () => 2000)
  assert.deepEqual(next.load(), { ...draft, remix })
  assert.equal(next.save({ ...draft, remix }), 'unchanged')
  assert.equal(storage.writes, 1)
  assert.equal(stored(storage).savedAt, 1000)
})

test('only the listed fields are stored', () => {
  const storage = memory()
  skinDrafts(storage, () => 1).save({
    ...draft,
    storeTicket: 'ticket',
    prompt: 'secret prompt',
    reference: 'secret reference',
    token: 'secret token',
    removeTicket: 'secret remove',
    history: [],
    remix: { ...remix, ticket: 'secret remix ticket' },
  })
  assert.doesNotMatch(storage.data.get(DRAFT_KEY), /secret/)
  assert.deepEqual(Object.keys(stored(storage)), [
    'version',
    'savedAt',
    'model',
    'pixels',
    'uploaded',
    'manuallyEdited',
    'storeTicket',
    'ticketAt',
    'remix',
  ])
})

test('broken, unknown and expired drafts are discarded', () => {
  const source = memory()
  skinDrafts(source, () => 1000).save(draft)
  const valid = stored(source)
  const transparent = Buffer.alloc(16384).toString('base64')
  for (const value of [
    '{',
    'null',
    ...[
      { version: 2 },
      { savedAt: 'now' },
      { model: 'wide' },
      { pixels: 'AAAA' },
      { pixels: '*'.repeat(valid.pixels.length) },
      { pixels: transparent },
      { uploaded: 1 },
      { manuallyEdited: null },
      { storeTicket: 5 },
      { storeTicket: 'ticket' },
      { remix: null },
      { remix: { ...remix, sourceId: 'x' } },
      { remix: { ...remix, name: 'a'.repeat(41) } },
    ].map((patch) => JSON.stringify({ ...valid, ...patch })),
  ]) {
    const storage = memory()
    storage.data.set(DRAFT_KEY, value)
    assert.equal(skinDrafts(storage, () => 1000).load(), undefined, value)
    assert.equal(storage.data.has(DRAFT_KEY), false, value)
  }
  assert.ok(skinDrafts(source, () => 1000 + DRAFT_MAX_AGE).load())
  assert.equal(skinDrafts(source, () => 1001 + DRAFT_MAX_AGE).load(), undefined)
  assert.equal(source.data.size, 0)
})

test('a ticket expires 23 hours after it was first saved, even after resaving', () => {
  const storage = memory()
  let time = 1000
  const drafts = skinDrafts(storage, () => time)
  drafts.save({ ...draft, storeTicket: 'ticket' })
  time += 3_600_000
  drafts.save({ ...draft, uploaded: false, storeTicket: 'ticket' })
  assert.equal(stored(storage).ticketAt, 1000)
  time = 1000 + TICKET_MAX_AGE
  const next = skinDrafts(storage, () => time)
  assert.equal(next.load().storeTicket, 'ticket')
  next.save({ ...draft, storeTicket: 'ticket' })
  assert.equal(stored(storage).ticketAt, 1000)
  time++
  const late = skinDrafts(storage, () => time).load()
  assert.equal(late.storeTicket, undefined)
  assert.deepEqual(late.pixels, pixels)
})

test('dropping the ticket removes it from storage, and clear removes the draft', () => {
  const storage = memory()
  const drafts = skinDrafts(storage, () => 1)
  drafts.save({ ...draft, storeTicket: 'ticket' })
  assert.equal(drafts.save(draft), 'saved')
  assert.equal('storeTicket' in stored(storage), false)
  assert.equal('ticketAt' in stored(storage), false)
  drafts.clear()
  assert.equal(storage.data.size, 0)
  assert.equal(drafts.save(draft), 'saved')
})

test('unavailable storage does not throw and a failed write is retried', () => {
  const fail = () => {
    throw new Error('QuotaExceededError')
  }
  for (const storage of [
    undefined,
    { getItem: fail, setItem: fail, removeItem: fail },
  ]) {
    const drafts = skinDrafts(storage)
    assert.equal(drafts.load(), undefined)
    assert.equal(drafts.save(draft), 'failed')
    assert.equal(drafts.save(draft), 'failed')
    drafts.clear()
  }
})

test('every locale has autosave messages', () => {
  for (const locale of LOCALES) {
    const copy = getSkinMakerUi(locale)
    for (const key of ['draftSaved', 'draftRestored', 'draftFailed', 'privacy'])
      assert.ok(copy[key]?.trim(), `${locale} ${key}`)
    assert.ok(copy.draftSaved.includes(copy.clear), locale)
    assert.ok(copy.privacy.includes(copy.clear), locale)
  }
})
