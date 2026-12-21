import { parse, stringify } from 'yaml'
import {
  extractStoryMarkdownTargets,
  localizeMarkdownLinks,
  localizeStoryTarget,
} from './markdown-targets.mjs'
import {
  hashSourceText,
  normalizeSourceText,
} from './translation-source-contract.mjs'

const pick = (source, keys) =>
  Object.fromEntries(
    keys
      .filter((key) => typeof source[key] === 'string')
      .map((key) => [key, source[key]]),
  )
const by = (items, index, project) =>
  Object.fromEntries(items.map((item) => [item[index], project(item)]))

export function projectFixedSource(path, text) {
  const value = JSON.parse(text)
  if (path.endsWith('/settings.json'))
    return {
      settings: {
        ...pick(value, ['title', 'shortTitle', 'description', 'logoAlt']),
        worlds: by(value.worlds, 'slug', (row) =>
          pick(row, ['title', 'imageAlt', 'statusLabel', 'description']),
        ),
      },
    }
  if (path.endsWith('/navigation.json'))
    return { navigation: by(value.items, 'href', (row) => row.text) }
  if (path.endsWith('/announcements.json'))
    return {
      announcements: by(value.items, 'id', (row) =>
        pick(row, ['title', 'text', 'linkLabel']),
      ),
    }
  const result = {
    pages: {
      [value.slug]: {
        pageName: value.pageName,
        meta: pick(value.meta, ['title', 'description']),
        sections: value.sections.map((row) => ({
          ...pick(row, [
            'titleCopy',
            'text',
            'imageAlt',
            'title',
            'shoulderCopy',
          ]),
          ...(typeof row.ctaButton?.label === 'string'
            ? { ctaLabel: row.ctaButton.label }
            : {}),
        })),
      },
    },
  }
  const community = value.community
  if (community)
    result.community = {
      ...pick(community, ['title', 'intro', 'heroCaption']),
      gallery: by(community.gallery, 'id', (row) =>
        pick(row, ['title', 'text', 'imageAlt', 'periodLabel']),
      ),
      events: by(community.events, 'id', (row) => pick(row, ['title', 'text'])),
      xPosts: by(community.xPosts, 'id', (row) => pick(row, ['label'])),
    }
  return result
}

export function storyParts(text) {
  const match = normalizeSourceText(text).match(
    /^---\n([\s\S]*?)\n---\n([\s\S]*)$/u,
  )
  if (!match) throw new Error('Story frontmatter is invalid.')
  return { fields: parse(match[1]), body: match[2] }
}

export function storyPayload(text) {
  const { fields, body } = storyParts(text)
  return {
    ...pick(fields, ['title', 'description', 'imageAlt']),
    tags: fields.tags,
    body,
  }
}

export const reviewedImageAlt = Symbol('reviewedImageAlt')
function protectedTokens(text, allowLocalizedAlt) {
  return [
    ...text.matchAll(
      /(?:https?:\/\/[^\s"'<>)、。]+|\{[a-z][a-z\d_-]*\}|\x60+[^]*?\x60+|<!--[^]*?-->|<\/?[A-Za-z][^>]*>)/giu,
    ),
  ].map(([token]) =>
    allowLocalizedAlt && token.startsWith('<img ')
      ? token.replace(/ alt="[^"<>]*"/u, ' alt=""')
      : token,
  )
}

export function assertTranslatedText(
  original,
  translated,
  { markdown = false, allowLocalizedAlt = false } = {},
) {
  if (
    typeof translated !== 'string' ||
    !translated.trim() ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]|\b(?:data|file|javascript|vbscript)\s*:/iu.test(
      translated,
    )
  )
    throw new Error('Translation contains invalid characters or no text.')
  if (!markdown && /<|https?:\/\//iu.test(translated))
    throw new Error('Fixed translations must contain plain text.')
  if (
    JSON.stringify(protectedTokens(original, allowLocalizedAlt)) !==
    JSON.stringify(protectedTokens(translated, allowLocalizedAlt))
  )
    throw new Error('Translation modified a protected token.')
}

export function buildTranslatedStory(original, translated, slug, locale) {
  const { fields, body } = storyParts(original)
  const expected = storyPayload(original)
  const output = { ...fields }
  for (const key of ['title', 'description', 'imageAlt']) {
    if (expected[key] === undefined) continue
    assertTranslatedText(expected[key], translated[key])
    output[key] = translated[key]
  }
  if (
    !Array.isArray(translated.tags) ||
    translated.tags.length !== expected.tags.length
  )
    throw new Error('Translation tags are incomplete.')
  output.tags = translated.tags.map((tag, index) => {
    assertTranslatedText(expected.tags[index], tag)
    return tag
  })
  assertTranslatedText(body, translated.body, {
    markdown: true,
    allowLocalizedAlt: translated[reviewedImageAlt] === true,
  })
  output.translationOf = slug
  output.sourceHash = 'sha256:' + hashSourceText(original)
  const result =
    '---\n' +
    stringify(output, { lineWidth: 0 }) +
    '---\n' +
    localizeMarkdownLinks(translated.body, locale).trimEnd() +
    '\n'
  const originalTargets = extractStoryMarkdownTargets(original)
  const outputTargets = extractStoryMarkdownTargets(result)
  const same = (left, right) => JSON.stringify(left) === JSON.stringify(right)
  if (
    !same(
      originalTargets.links.map(({ target }) =>
        localizeStoryTarget(locale, target),
      ),
      outputTargets.links.map(({ target }) => target),
    ) ||
    !same(
      originalTargets.images.map(({ target }) => target),
      outputTargets.images.map(({ target }) => target),
    ) ||
    outputTargets.missingReferences.length > 0
  )
    throw new Error('Translation changed Story link or image targets.')
  return result
}
