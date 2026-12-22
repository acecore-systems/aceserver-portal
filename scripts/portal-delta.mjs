import { fromMarkdown } from 'mdast-util-from-markdown'
import {
  reviewedImageAlt,
  storyParts,
  storyPayload,
  assertTranslatedText,
} from './portal-batch-content.mjs'
import {
  extractMarkdownTargets,
  localizeMarkdownLinks,
} from './markdown-targets.mjs'
import { hashSourceText } from './translation-source-contract.mjs'

function blocks(body) {
  return fromMarkdown(body).children.map(
    ({ position, type, depth, children }) => ({
      start: position.start.offset,
      end: position.end.offset,
      kind: [type, depth, type === 'list' ? children.length : null].join(':'),
      source: body.slice(position.start.offset, position.end.offset),
    }),
  )
}
function targets(text) {
  const { links, images, missingReferences } = extractMarkdownTargets(text)
  return JSON.stringify([
    links.map((x) => x.target),
    images.map((x) => x.target),
    missingReferences.map((x) => x.label),
  ])
}

export function validateDeltaValue(field, value) {
  assertTranslatedText(field.source, value, { markdown: field.markdown })
  if (
    field.markdown &&
    JSON.stringify(value.match(/<img [^>]*>/gu)) !==
      JSON.stringify(field.source.match(/<img [^>]*>/gu))
  )
    throw new Error('Changed image markup.')
  if (
    field.markdown &&
    (targets(value) !== targets(field.source) ||
      blocks(value).length !== 1 ||
      blocks(value)[0].kind !== field.kind)
  )
    throw new Error('Changed Markdown block has different structure or links.')
}

export function planStoryDelta(source, previous, translation, slug, locale) {
  const next = storyPayload(source)
  const fields = []
  const old = previous && storyPayload(previous)
  const existing = translation && storyPayload(translation)
  if (translation) {
    const meta = storyParts(translation).fields
    if (
      !previous ||
      meta.translationOf !== slug ||
      meta.sourceHash !== 'sha256:' + hashSourceText(previous)
    )
      throw new Error('Story delta requires a matching translation baseline.')
    // Reverse only link destinations before reapplying the normal locale rules.
    existing.body = localizeMarkdownLinks(existing.body, locale, (url) =>
      url.replace(
        new RegExp(
          '^((?:https://systems\\.acecore\\.net)?)/' + locale + '/',
          'u',
        ),
        '$1/',
      ),
    )
  }
  function slot(source, path, extra = {}) {
    const id = fields.length
    fields.push({ id, path, source, ...extra })
    return { slot: id }
  }
  const result = {}
  for (const key of ['title', 'description', 'imageAlt']) {
    if (next[key] !== undefined)
      result[key] =
        existing && next[key] === old[key] && existing[key]
          ? existing[key]
          : slot(next[key], [key])
  }
  result.tags = next.tags.map((tag, i) => {
    const index = old?.tags.indexOf(tag)
    return existing?.tags[index] ?? slot(tag, ['tags', i])
  })
  const prior = existing ? blocks(old.body) : []
  // Previously reviewed copies can move images and reference lists. Match
  // those by destination, then consume equivalent prose blocks in order.
  const buckets = new Map()
  const signature = (x) => x.kind + targets(x.source)
  for (const block of existing ? blocks(existing.body) : []) {
    const sig = signature(block)
    if (!buckets.has(sig)) buckets.set(sig, [])
    buckets.get(sig).push(block)
  }
  const localized = prior.map((x) => buckets.get(signature(x))?.shift())
  if (localized.some((x) => !x) || [...buckets.values()].some((a) => a.length))
    throw new Error('Story translation blocks cannot be safely aligned.')
  const available = new Map()
  for (const [i, x] of prior.entries()) {
    const key = x.source
    if (!available.has(key)) available.set(key, [])
    available.get(key).push(i)
  }
  // Preserve existing localized ordering of retained paragraphs and images.
  const nextBlocks = blocks(next.body)
  const matches = nextBlocks.map((x) => available.get(x.source)?.shift())
  const retained = matches.filter((i) => i !== undefined)
  if (retained.every((i, j) => j === 0 || i > retained[j - 1])) {
    retained.sort((a, b) => localized[a].start - localized[b].start)
    let k = 0
    for (let j = 0; j < matches.length; j++)
      if (matches[j] !== undefined) matches[j] = retained[k++]
  }
  const parts = []
  let cursor = 0
  for (const [i, x] of nextBlocks.entries()) {
    parts.push(next.body.slice(cursor, x.start))
    const reuse = localized[matches[i]]?.source
    parts.push(
      reuse ??
        (x.kind.startsWith('code:') || x.kind.startsWith('thematicBreak:')
          ? x.source
          : slot(x.source, ['body', i], { markdown: true, kind: x.kind })),
    )
    cursor = x.end
  }
  parts.push(next.body.slice(cursor))
  return {
    fields,
    fill(values) {
      if (!Array.isArray(values) || values.length !== fields.length)
        throw new Error('Story delta values missing.')
      fields.forEach((f, i) => validateDeltaValue(f, values[i]))
      const fill = (v) => (typeof v === 'string' ? v : values[v.slot])
      return {
        [reviewedImageAlt]: Boolean(existing),
        ...Object.fromEntries(
          Object.entries(result)
            .filter(([k]) => k !== 'tags')
            .map(([k, v]) => [k, fill(v)]),
        ),
        tags: result.tags.map(fill),
        body:
          existing && next.body === old.body
            ? existing.body
            : parts.map(fill).join(''),
      }
    },
  }
}
