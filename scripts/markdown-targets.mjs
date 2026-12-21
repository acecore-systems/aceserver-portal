import { fromMarkdown } from 'mdast-util-from-markdown'

const FRONTMATTER_PATTERN = /^---\s*\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/

function visitMarkdownTree(node, visitor) {
  visitor(node)
  if (!Array.isArray(node.children)) return
  for (const child of node.children) visitMarkdownTree(child, visitor)
}

function referenceDefinitionCandidates(source) {
  const labels = new Set()
  const starts = new Set()

  for (const match of source.matchAll(
    /(?<!\\)((?:\\\\)*)(!?)\[(?:\\.|[^\]\\\r\n]){1,999}\]\[((?:\\.|[^\]\\\r\n]){1,999})\]/g,
  )) {
    labels.add(match[3])
    starts.add((match.index ?? 0) + match[1].length)
  }
  for (const match of source.matchAll(
    /(?<!\\)((?:\\\\)*)(!?)\[((?:\\.|[^\]\\\r\n]){1,999})\]\[\]/g,
  )) {
    labels.add(match[3])
    starts.add((match.index ?? 0) + match[1].length)
  }

  return { labels, starts }
}

function missingMarkdownReferences(source, definitions) {
  const candidates = referenceDefinitionCandidates(source)
  if (candidates.labels.size === 0) return []

  const appendedDefinitions = [...candidates.labels]
    .map((label, index) => `[${label}]: /__missing-reference-${index}/`)
    .join('\n')
  const augmentedTree = fromMarkdown(`${source}\n\n${appendedDefinitions}\n`)
  const missingReferences = []
  const seen = new Set()

  visitMarkdownTree(augmentedTree, (node) => {
    if (node.type !== 'imageReference' && node.type !== 'linkReference') {
      return
    }
    if (
      definitions.has(node.identifier) ||
      node.position?.start?.offset === undefined ||
      node.position.start.offset >= source.length ||
      !candidates.starts.has(node.position.start.offset)
    ) {
      return
    }

    const key = `${node.type}:${node.position.start.offset}`
    if (seen.has(key)) return
    seen.add(key)
    missingReferences.push({
      label: node.label,
      line: node.position.start.line,
    })
  })

  return missingReferences
}

export function extractMarkdownTargets(source) {
  const tree = fromMarkdown(source)
  const definitions = new Map()

  visitMarkdownTree(tree, (node) => {
    if (node.type === 'definition' && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url)
    }
  })

  const images = []
  const links = []

  visitMarkdownTree(tree, (node) => {
    const isImage = node.type === 'image' || node.type === 'imageReference'
    const isLink = node.type === 'link' || node.type === 'linkReference'
    if (!isImage && !isLink) return

    const target =
      node.type === 'image' || node.type === 'link'
        ? node.url
        : definitions.get(node.identifier)
    const reference = {
      label: node.label,
      line: node.position?.start?.line,
    }

    if (typeof target !== 'string') return

    if (isImage) {
      images.push({ ...reference, alt: node.alt ?? '', target })
    } else {
      links.push({ ...reference, target })
    }
  })

  const missingReferences = missingMarkdownReferences(source, definitions)
  return { images, links, missingReferences }
}

export function extractStoryMarkdownTargets(source) {
  const frontmatter = source.match(FRONTMATTER_PATTERN)?.[0]
  const markdownSource = frontmatter ? source.slice(frontmatter.length) : source
  const lineOffset = frontmatter
    ? (frontmatter.match(/\r?\n/g) ?? []).length
    : 0
  const targets = extractMarkdownTargets(markdownSource)
  const withOriginalLine = (target) => ({
    ...target,
    line: target.line ? target.line + lineOffset : target.line,
  })

  return {
    images: targets.images.map(withOriginalLine),
    links: targets.links.map(withOriginalLine),
    missingReferences: targets.missingReferences.map(withOriginalLine),
  }
}

// The time attack index is published only in Japanese.
export function isJapaneseOnlyStoryTarget(target) {
  return target === '/time-attack/'
}

export function localizeStoryTarget(locale, target) {
  if (isJapaneseOnlyStoryTarget(target)) return target
  if (target.startsWith('/')) {
    return `/${locale}${target}`
  }

  try {
    const url = new URL(target)
    if (
      url.hostname === 'systems.acecore.net' &&
      !url.pathname.startsWith(`/${locale}/`)
    ) {
      url.pathname = `/${locale}${url.pathname}`
      return url.toString()
    }
  } catch {
    // Markdown fragments and other non-URL targets are compared as-is.
  }

  return target
}

export function localizeMarkdownLinks(
  source,
  locale,
  transform = (url) => localizeStoryTarget(locale, url),
) {
  const changes = []
  const definitions = new Set()
  const tree = fromMarkdown(source)
  visitMarkdownTree(tree, (node) => {
    if (node.type === 'linkReference') definitions.add(node.identifier)
  })
  visitMarkdownTree(tree, (node) => {
    if (
      node.type !== 'link' &&
      !(node.type === 'definition' && definitions.has(node.identifier))
    )
      return
    const target = transform(node.url)
    if (target === node.url) return
    const start = node.position.start.offset
    const segment = source.slice(start, node.position.end.offset)
    const offset = segment.lastIndexOf(node.url)
    if (offset < 0)
      throw new Error('Could not identify the exact Markdown link target.')
    changes.push({
      start: start + offset,
      end: start + offset + node.url.length,
      target,
    })
  })
  for (const change of changes.sort(
    (left, right) => right.start - left.start,
  )) {
    source =
      source.slice(0, change.start) + change.target + source.slice(change.end)
  }
  return source
}
