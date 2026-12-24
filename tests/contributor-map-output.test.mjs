import { readFile, stat } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'parse5'

const historyPhotos = JSON.parse(
  await readFile('src/data/history-photos.json', 'utf8'),
)

function* elements(root) {
  for (const child of root.childNodes ?? []) {
    if (child.tagName) yield child
    yield* elements(child)
  }
}
const attr = (node, key) => node.attrs?.find((a) => a.name === key)?.value
const has = (node, key) => attr(node, key) !== undefined
const hasClass = (node, key) => attr(node, 'class')?.split(/\s+/).includes(key)
// Only channels and threads whose posts are readable by regular members.
const incidentChannels = new Set([
  '774152638450237460',
  '773171457487929344',
  '882222021617012756',
  '779569416438415421',
  '982599800375623740',
  '868073783771144192',
  '1221015548985475112',
])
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
  test(`contributors output (${locale}): records, inline people, routes and media`, async () => {
    const prefix = locale === 'ja' ? '' : locale + '/'
    const doc = parse(
      await readFile(`dist/${prefix}contributors/index.html`, 'utf8'),
    )
    const home = parse(await readFile(`dist/${prefix}index.html`, 'utf8'))
    const path = `/${prefix}contributors/`
    const homeNodes = [...elements(home)]
    const contributorNodes = [...elements(doc)]
    const search = parse(
      await readFile(`dist/${prefix}search/index.html`, 'utf8'),
    )
    const searchRoot = [...elements(search)].find((el) =>
      has(el, 'data-site-search'),
    )
    const chapters = JSON.parse(attr(searchRoot, 'data-history'))
    assert.ok(chapters.length > 0)
    for (const { url } of chapters) {
      assert.ok(url.startsWith(path + '#chapter-'))
      assert.ok(
        contributorNodes.some((el) => attr(el, 'id') === url.split('#')[1]),
        url,
      )
    }
    for (const menu of ['desktop-nav', 'mobile-nav']) {
      const homeNav = homeNodes.find((el) => hasClass(el, menu))
      const pageNav = contributorNodes.find((el) => hasClass(el, menu))
      assert.equal(
        [...elements(homeNav)].filter((el) => attr(el, 'href') === path).length,
        1,
      )
      const current = [...elements(pageNav)].find(
        (el) => attr(el, 'href') === path,
      )
      assert.equal(attr(current, 'aria-current'), 'page')
    }
    const hero = homeNodes.find(
      (el) => attr(el, 'data-page-hero-variant') === 'home',
    )
    const preview = homeNodes.find((el) => attr(el, 'id') === 'history-preview')
    assert.ok(preview)
    assert.ok(
      [...elements(hero)].some((el) => attr(el, 'href') === '#history-preview'),
    )
    assert.ok(
      [...elements(hero)].some((el) => attr(el, 'data-discord-cta') === 'home'),
    )
    const homeSections = hero.parentNode.childNodes.filter((el) =>
      ['header', 'section'].includes(el.tagName),
    )
    assert.equal(homeSections[homeSections.indexOf(hero) + 1], preview)
    assert.ok(!homeNodes.some((el) => hasClass(el, 'contributors-teaser')))
    const anchors = [
      'history',
      'roadmap',
      'chapter-2020-12-21-team',
      'chapter-2022-07-23-rebuild',
      'event-harubiePveMap',
      'event-newAmagiMainLine',
    ]
    assert.deepEqual(
      [...elements(preview)]
        .filter((el) => el.tagName === 'time')
        .map((el) => attr(el, 'datetime')),
      ['2020-12', '2022-07', '2024-03', '2026-04'],
    )
    const previewLinks = [...elements(preview)].filter(
      (el) => el.tagName === 'a',
    )
    assert.deepEqual(
      previewLinks.map((el) => attr(el, 'href')),
      anchors.map((id) => path + '#' + id),
    )
    assert.ok(
      anchors.every((id) =>
        contributorNodes.some((el) => attr(el, 'id') === id),
      ),
    )
    const photo = [...elements(preview)].find((el) => el.tagName === 'figure')
    const previewImage = [...elements(photo)].find((el) => el.tagName === 'img')
    assert.ok(attr(previewImage, 'alt'))
    assert.equal(attr(previewImage, 'loading'), 'lazy')
    assert.ok(
      (await stat('dist' + attr(previewImage, 'src'))).size < 100 * 1024,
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
    assert.equal(entries.length, 108)
    const incidents = nodes.filter((el) => has(el, 'data-incident'))
    assert.equal(incidents.length, 22)
    const filter = nodes.find((el) => attr(el, 'id') === 'history-incidents')
    assert.equal(attr(filter, 'data-lane'), 'incidents')
    const index = nodes.find((el) => attr(el, 'id') === 'history-rebuild')
    const links = [...elements(index)].filter((el) => el.tagName === 'a')
    const targetIds = links.map((el) => attr(el, 'href').slice(1))
    assert.deepEqual(
      targetIds,
      incidents.map((el) => attr(el.parentNode.parentNode, 'id')),
    )
    assert.ok(targetIds.includes('chapter-2022-07-23-team'))
    assert.ok(targetIds.includes('chapter-2022-07-23-rebuild'))
    assert.ok(!targetIds.includes('chapter-2025-09-22-rebuild'))
    assert.ok(!targetIds.includes('chapter-2024-03-22-team'))
    const azkaban = [
      'chapter-2024-03-21-crisis',
      'chapter-2024-03-23-discussion',
      'chapter-2024-04-12-discussion',
      'chapter-2026-08-09-crisis',
    ]
    const sources = new Set()
    const date = (node) =>
      attr(
        [...elements(node)].find((n) => n.tagName === 'time'),
        'datetime',
      )
    for (const [i, el] of incidents.entries()) {
      assert.equal(date(links[i]), date(el))
      assert.ok(
        [...elements(el)].some((n) => attr(n, 'href') === '#history-incidents'),
      )
      const posts = [...elements(el)].filter((n) =>
        attr(n, 'href')?.startsWith('https://discord.com/'),
      )
      assert.ok(posts.length > 0)
      for (const post of posts) {
        const url = attr(post, 'href')
        const channel =
          /^https:\/\/discord\.com\/channels\/737538781024092170\/(\d+)\/\d+$/.exec(
            url,
          )?.[1]
        assert.ok(incidentChannels.has(channel), url)
        sources.add(url)
      }
      const neighbors = [...elements(el)]
        .filter((n) => hasClass(n, 'incident-neighbor'))
        .map((n) => attr(n, 'href').slice(1))
      for (const id of neighbors) assert.ok(targetIds.includes(id))
      const position = azkaban.indexOf(targetIds[i])
      if (position >= 0) {
        assert.deepEqual(
          neighbors,
          azkaban.filter((_, j) => Math.abs(position - j) === 1),
        )
      }
      if (date(el) === '2024-08-17') assert.deepEqual(neighbors, [])
      if (position >= 0 || ['2024-08-17', '2026-08-07'].includes(date(el))) {
        assert.equal(attr(el, 'data-record-people'), '[]')
        assert.ok(![...elements(el)].some((n) => has(n, 'data-person')))
        if (locale === 'ja' && position >= 0) {
          const label =
            attr(el, 'data-kind') === 'discussion'
              ? '参加者の議論'
              : '運営のお知らせ'
          assert.equal(posts.length, [3, 4, 4, 2][position])
          for (const link of posts)
            assert.ok(link.childNodes.some((n) => n.value?.includes(label)))
        }
      }
    }
    assert.equal(sources.size, 67)
    const personButtons = nodes.filter((el) => has(el, 'data-person'))
    assert.ok(personButtons.length > entries.length)
    assert.ok(!nodes.some((el) => hasClass(el, 'faces')))
    for (const button of personButtons) {
      assert.equal(button.tagName, 'button')
      assert.equal(attr(button, 'aria-haspopup'), 'dialog')
      assert.ok(
        [...elements(button)].some(
          (el) => el.tagName === 'img' || hasClass(el, 'history-initial'),
        ),
      )
      let copy = false
      for (let parent = button.parentNode; parent; parent = parent.parentNode) {
        assert.ok(!['a', 'h4', 'h5', 'header'].includes(parent.tagName))
        if (
          hasClass(parent, 'history-copy') ||
          hasClass(parent, 'history-credits')
        )
          copy = true
      }
      assert.ok(copy, attr(button, 'data-person'))
    }
    for (const detail of nodes.filter((el) => has(el, 'data-profile-name'))) {
      assert.ok(has(detail, 'hidden'))
      const id = attr(detail, 'data-person-detail')
      assert.ok(personButtons.some((el) => attr(el, 'id') === 'profile-' + id))
      assert.ok([...elements(detail)].some((el) => el.tagName === 'p'))
      assert.ok([...elements(detail)].some((el) => el.tagName === 'a'))
    }
    if (locale === 'ja') {
      assert.equal(
        personButtons.filter((button) => attr(button, 'data-person') === 'みか')
          .length,
        2,
      )
      const namesInProse = new Set(
        personButtons
          .filter((button) =>
            ['p', 'li', 'strong'].includes(button.parentNode.tagName),
          )
          .flatMap((button) => [...elements(button)])
          .filter((el) => hasClass(el, 'history-person-label'))
          .map((el) => el.childNodes[0].value),
      )
      for (const name of [
        'Moon',
        'sh',
        'YM',
        'NCGpotechi',
        '山田',
        'ゆり',
        'はっくん',
        '西木野瀬賀氏',
        '瑠奈',
        'あかりん',
        '椛',
        'ミンク',
        '雑っ区',
        'ウェンティ',
        '村人J',
        'あまつ',
      ])
        assert.ok(namesInProse.has(name), name)
    }
    const mugi = personButtons.filter((button) =>
      [...elements(button)].some(
        (el) =>
          hasClass(el, 'history-person-label') &&
          ['ﾑｷﾞ', 'Mugi', 'Муги', '무기'].includes(el.childNodes[0].value),
      ),
    )
    assert.ok(mugi.length >= (locale === 'ja' ? 21 : 1))
    for (const button of mugi)
      assert.ok(
        [...elements(button)].some(
          (el) => attr(el, 'src') === '/uploads/contributors/mugishino.png',
        ),
      )
    const nameGroups = JSON.parse(attr(root, 'data-name-groups'))
    assert.deepEqual(
      nameGroups.find((group) => group.includes('Master_Yinfe')),
      ['PillowKebap', 'Master_Yinfe'],
    )
    assert.deepEqual(
      nameGroups.find((group) => group.includes('entoYamKalRZO64')),
      ['NocolorMercury80', 'エント', 'entoYamKalRZO64'],
    )
    for (const [id, name] of [
      ['event-timeTrialRulesOisiisyouyu', 'entoYamKalRZO64'],
      ['event-circuitBuildingIdeas', 'NocolorMercury80'],
    ]) {
      const activity = nodes.find((el) => attr(el, 'id') === id)
      const displays = [...elements(activity)].filter(
        (el) => attr(el, 'data-person') === name,
      )
      assert.ok(displays.length > 0, name)
      for (const display of displays) {
        const children = [...elements(display)]
        const label = children.find((el) =>
          hasClass(el, 'history-person-label'),
        )
        const image = children.find((el) => el.tagName === 'img')
        assert.equal(label.childNodes[0].value, name)
        assert.equal(
          attr(image, 'src'),
          '/uploads/contributors/nocolormercury80.png',
        )
      }
    }
    const tower = nodes.find(
      (el) => attr(el, 'id') === 'event-betweenTowerNoneViolet',
    )
    const faces = [...elements(tower)].filter((el) =>
      ['Master_Yinfe', 'PillowKebap'].includes(attr(el, 'data-person')),
    )
    assert.ok(faces.length > 0)
    assert.ok(faces.every((el) => attr(el, 'data-person') === 'Master_Yinfe'))
    for (const face of faces) {
      const skin = [...elements(face)].find((el) => el.tagName === 'img')
      assert.ok(skin)
      assert.equal(attr(skin, 'src'), '/uploads/contributors/pillowkebap.png')
    }
    const handover = nodes.find(
      (el) => attr(el, 'id') === 'chapter-2021-08-27-team',
    )
    const handoverNames = [...elements(handover)]
      .filter((el) => has(el, 'data-person'))
      .map((el) => attr(el, 'data-person'))
    assert.ok(handoverNames.includes('Gui'))
    assert.ok(handoverNames.includes('KOTA-SAN'))
    assert.ok(
      ![...elements(handover)].some((el) => hasClass(el, 'history-credits')),
    )
    const festival = nodes.find((el) => attr(el, 'id') === 'event-festival')
    if (locale === 'ja') {
      for (const [displayName, alias] of [
        ['いぬねこ', 'inuneko7777'],
        ['エント', 'NocolorMercury80'],
      ]) {
        const matchingName = [...elements(festival)].find(
          (el) =>
            attr(el, 'data-person') === displayName &&
            el.parentNode.childNodes.some((child) =>
              child.value?.includes(`（${alias}）`),
            ),
        )
        assert.ok(matchingName, displayName)
      }
    }
    const festivalCredits = JSON.parse(attr(festival, 'data-record-people'))
    assert.equal(festivalCredits.length, 18)
    const festivalNames = [...elements(festival)].map((el) =>
      attr(el, 'data-person'),
    )
    assert.ok(festivalCredits.every((name) => festivalNames.includes(name)))
    // A single chronological rail spans all activity cards. Undated plans
    // must never get a fabricated day or month.
    const origin = nodes.find((el) => hasClass(el, 'origin'))
    assert.equal(attr(origin, 'id'), 'year-2020')
    assert.ok([...elements(origin)].some((el) => hasClass(el, 'rail-start')))
    const originNodes = [...elements(origin)]
    const firstChat = originNodes.find((el) => el.tagName === 'time')
    assert.ok(firstChat)
    assert.equal(attr(firstChat, 'datetime'), '2020-07-28')
    const dateLabel = new Intl.DateTimeFormat(locale, {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date('2020-07-28'))
    assert.equal(firstChat.childNodes[0].value.trim(), dateLabel)
    for (const href of [
      'https://discord.com/channels/737538781024092170/737538781024092173/737597146961936454',
      'https://discord.com/channels/737538781024092170/774152638450237460/880745650009047080',
    ])
      assert.ok(originNodes.some((el) => attr(el, 'href') === href))
    const rail = nodes.filter((el) => hasClass(el, 'rail-route'))
    assert.equal(rail.length, 1)
    assert.ok(!nodes.some((el) => hasClass(el, 'rail-buffer')))
    assert.ok(
      !nodes.some(
        (el) =>
          el.tagName === 'nav' ||
          el.tagName === 'input' ||
          attr(el, 'id') === 'map-heading',
      ),
    )
    assert.ok(
      !contributorNodes.some((el) =>
        ['#history', '#roadmap', '#records'].includes(attr(el, 'href')),
      ),
    )
    const stations = nodes.filter((el) => has(el, 'data-station'))
    assert.ok(stations.some((el) => has(el, 'data-right')))
    assert.ok(stations.some((el) => !has(el, 'data-right')))
    const periods = nodes.filter((el) => hasClass(el, 'rail-period'))
    const months = []
    const days = []
    for (const period of periods) {
      const sign = period.childNodes.find((el) => el.tagName === 'time')
      if (!sign) {
        assert.ok([...elements(period)].some((el) => has(el, 'data-future')))
        continue
      }
      const month = attr(sign, 'datetime')
      months.push(month)
      for (const day of elements(period)) {
        if (!hasClass(day, 'rail-day')) continue
        const date = attr(day, 'datetime')
        assert.match(date, /^\d{4}-\d\d-\d\d$/)
        assert.equal(date.slice(0, 7), month)
        days.push(date)
      }
    }
    assert.ok(months.length >= 60)
    assert.ok(days.length > 300)
    assert.deepEqual(months, [...new Set(months)].sort())
    assert.deepEqual(days, [...days].sort())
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
    const sourcePhotos = nodes.filter((el) => has(el, 'data-history-source'))
    assert.equal(
      nodes.filter(
        (el) => has(el, 'data-photo') && !has(el, 'data-photo-source'),
      ).length,
      72,
    )
    const renderedPhotos = new Map(
      sourcePhotos.map((figure) => {
        const children = [...elements(figure)]
        const image = children.find((node) => node.tagName === 'img')
        const zoom = children.find((node) => has(node, 'data-photo'))
        const source = attr(figure, 'data-history-source')
        assert.equal(attr(zoom, 'data-photo-source'), source)
        assert.ok(children.some((node) => attr(node, 'href') === source))
        assert.ok(attr(image, 'alt')?.trim())
        assert.equal(attr(zoom, 'aria-label'), attr(image, 'alt'))
        const caption = children.find((node) => node.tagName === 'figcaption')
        assert.ok(
          caption.childNodes.some(
            (node) => node.value?.trim() === attr(image, 'alt'),
          ),
        )
        assert.equal(attr(image, 'loading'), 'lazy')
        return [source + ' ' + attr(zoom, 'href'), image]
      }),
    )
    const expectedPhotos = Object.entries(historyPhotos).flatMap(
      ([source, images]) =>
        images.map(({ file, width, height }, index) => ({
          source,
          file,
          width,
          height,
          position: images.length > 1 ? ` (${index + 1}/${images.length})` : '',
        })),
    )
    assert.equal(renderedPhotos.size, expectedPhotos.length)
    assert.ok(
      sourcePhotos.some((figure) =>
        attr(figure, 'data-history-source').endsWith('/779638511208103936'),
      ),
    )
    for (const { source, file, width, height, position } of expectedPhotos) {
      const image = renderedPhotos.get(source + ' /uploads/' + file)
      assert.ok(image, source + ' ' + file)
      assert.equal(attr(image, 'width'), String(width))
      assert.equal(attr(image, 'height'), String(height))
      assert.ok(attr(image, 'alt').endsWith(position), source + ' ' + file)
      assert.match(file, /^history\/[a-zA-Z0-9_-]+\.webp$/)
      const thumbnail = '/uploads/' + file.replace(/\.webp$/, '-sm.webp')
      assert.equal(attr(image, 'src'), thumbnail)
      assert.ok((await stat('dist' + thumbnail)).size > 0)
      assert.ok((await stat('dist/uploads/' + file)).size > 0)
    }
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
    assert.equal(new Set(films).size, 39)
    assert.ok(!films.includes('HGi8P4laYTA'))
    assert.ok(films.includes('kM4xFR0zjLM'))
    const moments = nodes.filter((el) => has(el, 'data-start'))
    assert.equal(moments.length, 48)
    const posts = nodes.filter((el) => has(el, 'data-post-media'))
    for (const post of posts)
      assert.match(
        attr(post, 'href'),
        /^https:\/\/discord\.com\/channels\/737538781024092170\/\d+\/\d+$/,
      )
    for (const [kind, total] of [
      ['photo', 82],
      ['film', 18],
    ]) {
      const sources = new Set(
        posts
          .filter((el) => attr(el, 'data-post-media') === kind)
          .map((el) => attr(el, 'href')),
      )
      assert.equal(sources.size, total)
    }
    for (const moment of moments) {
      const url = new URL(attr(moment, 'href'))
      assert.equal(url.searchParams.get('v'), attr(moment, 'data-film'))
      assert.equal(url.searchParams.get('t'), attr(moment, 'data-start') + 's')
    }
    assert.ok(
      moments.some(
        (el) =>
          attr(el, 'data-film') === 'jQzpb3h4dMA' &&
          attr(el, 'data-start') === '13376',
      ),
    )
    for (const id of [
      'chapter-2022-06-02-rebuild',
      'chapter-2022-06-04-rebuild',
      'chapter-2024-02-11-memory',
    ]) {
      assert.ok(
        nodes.some((el) => attr(el, 'id') === id),
        id,
      )
    }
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
