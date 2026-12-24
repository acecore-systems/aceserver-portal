import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { parse } from 'parse5'

test('Japanese archive preserves roles and sources and consolidates public labels', () => {
  const { events, groups } = JSON.parse(
    execFileSync(process.execPath, ['scripts/export-history-archive.mjs'], {
      maxBuffer: 4 * 1024 * 1024,
      encoding: 'utf8',
    }),
  )
  const published = JSON.parse(
    readFileSync('dist/history-knowledge.json', 'utf8'),
  )
  assert.equal(published.schema, 1)
  const notice = events.find((e) => e.anchor === 'chapter-2024-03-21-crisis')
  const discussion = events.find(
    (e) => e.anchor === 'chapter-2024-03-23-discussion',
  )
  const statement = events.find(
    (e) => e.anchor === 'chapter-2024-04-12-discussion',
  )
  const reminder = events.find((e) => e.anchor === 'chapter-2026-08-09-crisis')
  assert.match(notice.heading, /アズカバン.*枝豆事件/)
  assert.match(notice.summary, /OP権限やクリエイティブ.*告知.*謝罪.*破棄/)
  assert.match(notice.summary, /誰がどの権限.*記されていない/)
  assert.match(discussion.summary, /参加者.*メインサーバー.*見解を待つ/)
  assert.match(statement.summary, /謝罪の前.*サポーターからの除名/)
  assert.match(reminder.summary, /自分で処分せず.*枝豆事件.*まだ持っていれば/)
  assert.deepEqual(
    statement.sources.map((url) => url.split('/').at(-1)),
    [
      '1228305455751626813',
      '1228635400226996254',
      '1228641486074286091',
      '1228953452126797845',
    ],
  )
  for (const event of [notice, reminder]) {
    assert.ok(
      event.sources.some((url) =>
        url.endsWith('/774152638450237460/1536316824780800040'),
      ),
    )
  }
  assert.ok(
    notice.sources.some((url) =>
      url.endsWith('/774152638450237460/1220393873814065176'),
    ),
  )
  assert.ok(
    discussion.sources.some((url) =>
      url.endsWith('/1221015548985475112/1221018116713349201'),
    ),
  )
  assert.deepEqual(
    [notice, discussion, statement, reminder].flatMap((e) => e.people),
    [],
  )
  assert.deepEqual(published.groups, groups)
  assert.deepEqual(
    published.events,
    events.map(({ roles, sources, ...item }) => item),
  )
  assert.ok(
    published.events.some(
      (e) => e.date === '2022-04-29' && /40点.*40点.*20点/.test(e.summary),
    ),
  )
  const byName = new Map()
  for (const group of groups) {
    for (const name of group) {
      assert.ok(!byName.has(name))
      byName.set(name, group[0])
      assert.doesNotMatch(name, /^\d{16,}$/)
    }
  }
  const page = parse(readFileSync('dist/contributors/index.html', 'utf8'))
  const anchors = new Set()
  function visit(node) {
    for (const a of node.attrs ?? []) if (a.name === 'id') anchors.add(a.value)
    for (const child of node.childNodes ?? []) visit(child)
  }
  visit(page)
  assert.equal(events.filter((e) => e.kind === 'activity').length, 788)
  assert.equal(events.flatMap((e) => e.roles).length, 65)
  assert.equal(new Set(events.map((e) => e.id)).size, events.length)
  assert.deepEqual(byName.get('taibon852'), byName.get('たいぼん'))
  assert.equal(byName.get('たいぼん'), '_BE_taibon0727')
  for (const e of events) {
    assert.ok(anchors.has(e.anchor), e.anchor)
    assert.ok(e.summary)
    if (e.kind === 'future') assert.equal(e.date, null)
    else assert.match(e.date, /^20\d\d(-\d\d){0,2}$/)
    const keys = e.people.map((name) => byName.get(name) ?? name)
    assert.equal(keys.length, new Set(keys).size, e.heading)
    for (const source of e.sources)
      assert.equal(new URL(source).protocol, 'https:')
    for (const role of e.roles) {
      assert.ok(e.sources.includes(role.source))
      assert.ok(role.role)
      assert.ok(
        role.name === role.player || byName.get(role.name) === role.player,
      )
    }
  }
  assert.equal(byName.get('entoYamKalRZO64'), 'NocolorMercury80')
  assert.equal(byName.get('エント'), 'NocolorMercury80')
  assert.ok(!byName.has('entoYam') && !byName.has('nocolormercury80'))
  assert.ok(
    events.some(
      (e) =>
        e.kind === 'activity' &&
        e.anchor === 'event-timeTrialRulesOisiisyouyu' &&
        e.people.includes('entoYamKalRZO64') &&
        e.summary.includes('entoYamKalRZO64'),
    ),
  )
  assert.ok(
    events.some(
      (e) =>
        e.anchor === 'event-circuitBuildingIdeas' &&
        e.people.includes('NocolorMercury80'),
    ),
  )
  assert.equal(byName.get('Master_Yinfe'), 'PillowKebap')
  assert.ok(!byName.has('Master') && !byName.has('マスター'))
  const activities = events.filter(
    (e) =>
      e.kind === 'activity' &&
      e.people.some((n) => byName.get(n) === 'PillowKebap'),
  )
  assert.ok(
    activities.some(
      (e) =>
        e.summary.includes('Master_Yinfe') && e.summary.includes('エース杯'),
    ),
  )
  assert.ok(
    activities.some(
      (e) => e.summary.includes('PillowKebap') && e.summary.includes('養蜂家'),
    ),
  )
  const tower = activities.filter(
    (e) => e.anchor === 'event-betweenTowerNoneViolet',
  )
  const report = tower.find((e) => e.summary.includes('養蜂家'))
  assert.ok(report.people.includes('PillowKebap'))
  assert.ok(!report.people.includes('Gui'))
  assert.ok(
    tower.some(
      (e) => e.people.includes('Master_Yinfe') && e.people.includes('Gui'),
    ),
  )
  const casino = events.find((e) => e.heading === 'POCKET ACES CASINO')
  assert.equal(
    casino.people.filter((n) => byName.get(n) === '_BE_taibon0727').length,
    1,
  )
  const note = events.find(
    (e) =>
      e.summary.includes('POCKET ACES CASINO') &&
      e.summary.includes('編集はtaibon0727'),
  )
  assert.ok(note.summary.includes('_BE_taibon0727'))
})
