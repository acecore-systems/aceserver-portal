import { parsers } from 'prettier/plugins/typescript'
import { format } from 'prettier'
import {
  projectFixedSource,
  assertTranslatedText,
} from './portal-batch-content.mjs'

const variables = {
  en: 'en',
  'zh-cn': 'zhCn',
  es: 'es',
  pt: 'pt',
  fr: 'fr',
  ko: 'ko',
  de: 'de',
  ru: 'ru',
}
const own = (value, key) =>
  value != null && Object.hasOwn(value, key) ? value[key] : undefined

function alignArrays(before, after) {
  const used = new Set()
  return after.map((row, index) => {
    let prior = before.findIndex(
      (item, slot) =>
        !used.has(slot) && JSON.stringify(item) === JSON.stringify(row),
    )
    if (prior < 0 && before.length === after.length && !used.has(index))
      prior = index
    if (prior >= 0) used.add(prior)
    return prior
  })
}

export function planFixedTranslation(path, before, after, existing) {
  const fields = []
  const visit = (old, next, translated, fieldPath = []) => {
    if (typeof next === 'string') {
      if (old === next && typeof translated === 'string') return translated
      const id = fields.length
      fields.push({
        id,
        path: fieldPath,
        source: next,
        previousSource: old ?? null,
        previousTranslation: typeof translated === 'string' ? translated : null,
      })
      return { translationSlot: id }
    }
    if (Array.isArray(next)) {
      const prior = Array.isArray(old) ? old : []
      const alignment = alignArrays(prior, next)
      return next.map((value, index) =>
        visit(
          prior[alignment[index]],
          value,
          own(translated, alignment[index]),
          [...fieldPath, index],
        ),
      )
    }
    return Object.fromEntries(
      Object.entries(next).map(([key, value]) => [
        key,
        visit(own(old, key), value, own(translated, key), [...fieldPath, key]),
      ]),
    )
  }
  const prior = before === null ? {} : projectFixedSource(path, before)
  const next = after === null ? {} : projectFixedSource(path, after)
  return { path, prior, next, fields, value: visit(prior, next, existing) }
}

export function fillFixedTranslation(task, responses) {
  if (!Array.isArray(responses) || responses.length !== task.fields.length)
    throw new Error('Fixed translation field count is invalid.')
  task.fields.forEach((field, index) =>
    assertTranslatedText(field.source, responses[index]),
  )
  const fill = (value) => {
    if (typeof value === 'string') return value
    if (Array.isArray(value)) return value.map(fill)
    if (Object.hasOwn(value, 'translationSlot'))
      return responses[value.translationSlot]
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, fill(child)]),
    )
  }
  return fill(task.value)
}

export function mergeFixedTranslation(fixed, task, updates) {
  for (const key of Object.keys(task.next)) {
    if (key === 'pages') {
      for (const slug of Object.keys(task.prior.pages ?? {}))
        delete fixed.pages[slug]
      for (const [slug, value] of Object.entries(updates.pages))
        Object.defineProperty(fixed.pages, slug, {
          value,
          enumerable: true,
          configurable: true,
          writable: true,
        })
    } else fixed[key] = updates[key]
  }
  if (!task.next.pages && task.prior.pages) {
    for (const slug of Object.keys(task.prior.pages)) delete fixed.pages[slug]
  }
  if (!task.next.community && task.prior.community)
    throw new Error('The Portal home page must retain its community section.')
}

export async function writeFixedTranslations(sourceText, locales, sourceHash) {
  const source = await parsers.typescript.parse(sourceText)
  const declarations = source.body
    .filter((node) => node.type === 'VariableDeclaration')
    .flatMap((node) => node.declarations)
  const changes = []
  for (const [locale, values] of locales) {
    const declaration = declarations.find(
      (node) => node.id.name === variables[locale],
    )
    if (declaration?.init?.type !== 'ObjectExpression')
      throw new Error('Missing translation locale declaration.')
    const fields = { ...values, sourceHash }
    for (const [key, value] of Object.entries(fields)) {
      if (
        ![
          'sourceHash',
          'settings',
          'navigation',
          'announcements',
          'community',
          'pages',
        ].includes(key)
      )
        throw new Error('Unknown fixed translation field.')
      const property = declaration.init.properties.find(
        (node) =>
          node.type === 'Property' && !node.computed && node.key.name === key,
      )
      if (!property) throw new Error('Missing fixed translation field.')
      const [start, end] = property.value.range
      const text = await format('const value = ' + JSON.stringify(value), {
        parser: 'typescript',
        singleQuote: true,
        semi: false,
        trailingComma: 'all',
      })
      const formatted = text
        .trimEnd()
        .slice('const value = '.length)
        .replaceAll('\n', '\n  ')
      changes.push({ start, end, formatted })
    }
  }
  let result = sourceText
  for (const { start, end, formatted } of changes.sort(
    (left, right) => right.start - left.start,
  )) {
    result = result.slice(0, start) + formatted + result.slice(end)
  }
  return result
}
