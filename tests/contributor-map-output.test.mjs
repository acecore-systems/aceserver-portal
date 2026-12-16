import { readFile, stat } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'parse5'

function* elements(root) {
  for (const child of root.childNodes ?? []) {
    if (child.tagName) yield child
    yield* elements(child)
  }
}
const attr = (node, key) => node.attrs.find((a) => a.name === key)?.value
const has = (node, key) => attr(node, key) !== undefined
const hasClass = (node, key) => attr(node, 'class')?.split(/\s+/).includes(key)
for (const locale of [
  'ja',
  'en',
  'zh-cn',
  'ko',
  'es',
  'pt',
  'fr',
  'de',
  'ru',
]) {
  test(`contributors output (${locale}): records, faces, routes and media`, async () => {
    const prefix = locale === 'ja' ? '' : locale + '/'
    const doc = parse(
      await readFile(`dist/${prefix}contributors/index.html`, 'utf8'),
    )
    const root = [...elements(doc)].find((el) => attr(el, 'id') === 'history')
    assert.ok(root)
    const nodes = [...elements(root)]
    const ids = nodes.map((el) => attr(el, 'id')).filter(Boolean)
    assert.equal(ids.length, new Set(ids).size)
    for (const node of nodes.filter((el) => attr(el, 'href')?.startsWith('#')))
      assert.ok(ids.includes(attr(node, 'href').slice(1)), attr(node, 'href'))
    const entries = nodes.filter(
      (el) => hasClass(el, 'stop') || hasClass(el, 'chapter'),
    )
    assert.equal(entries.length, 90)
    for (const node of entries) {
      assert.ok(
        [...elements(node)].some(
          (el) =>
            has(el, 'data-person') ||
            (hasClass(el, 'faces') &&
              [...elements(el)].some((face) => face.tagName === 'img')),
        ),
        attr(node, 'id') ?? attr(node, 'data-kind'),
      )
    }
    const nameGroups = JSON.parse(attr(root, 'data-name-groups'))
    assert.deepEqual(
      nameGroups.find((group) => group.includes('Master_Yinfe')),
      ['PillowKebap', 'Master_Yinfe'],
    )
    const tower = nodes.find(
      (el) => attr(el, 'id') === 'event-betweenTowerNoneViolet',
    )
    const faces = [...elements(tower)].filter((el) =>
      ['Master_Yinfe', 'PillowKebap'].includes(attr(el, 'data-person')),
    )
    assert.equal(faces.length, 1)
    assert.equal(attr(faces[0], 'data-person'), 'Master_Yinfe')
    const skin = [...elements(faces[0])].find((el) => el.tagName === 'img')
    assert.ok(skin)
    assert.equal(attr(skin, 'src'), '/uploads/contributors/pillowkebap.png')
    const festival = nodes.find((el) => attr(el, 'id') === 'event-festival')
    assert.equal(
      [...elements(festival)].filter((el) => has(el, 'data-person')).length,
      18,
    )
    const records = nodes.filter((el) => has(el, 'data-records'))
    let count = 0
    for (const node of records) {
      assert.equal(node.tagName, 'section')
      for (const el of elements(node)) {
        assert.ok(!['details', 'summary'].includes(el.tagName))
        if (has(el, 'data-search')) count++
      }
    }
    assert.equal(count, 788)
    assert.equal(nodes.filter((el) => has(el, 'data-photo')).length, 46)
    const future = nodes.filter((el) => has(el, 'data-future'))
    assert.equal(future.length, 5)
    assert.equal(attr(future[0], 'id'), 'roadmap')
    assert.ok(
      future.every(
        (el) =>
          has(el, 'data-station') &&
          ![...elements(el)].some((x) => x.tagName === 'time'),
      ),
    )
    assert.equal(
      nodes.filter((el) => attr(el, 'data-kind') === 'hatt').length,
      4,
    )
    assert.equal(
      nodes.filter((el) => attr(el, 'data-kind') === 'past').length,
      2,
    )
    const films = nodes
      .filter((el) => has(el, 'data-film'))
      .map((el) => attr(el, 'data-film'))
    assert.equal(new Set(films).size, 36)
    assert.ok(!films.includes('HGi8P4laYTA'))
    for (const id of films) assert.match(id, /^[A-Za-z0-9_-]{11}$/)
    for (const url of new Set(
      nodes.filter((el) => el.tagName === 'img').map((el) => attr(el, 'src')),
    )) {
      if (url.startsWith('/uploads/'))
        assert.ok((await stat('dist' + url)).size > 0)
      else
        assert.match(
          url,
          /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]{11}\/hq(?:default|[123])\.jpg$/,
        )
    }
  })
}
