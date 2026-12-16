import { parseFragment, serialize, type DefaultTreeAdapterTypes } from 'parse5'
import {
  badge,
  distinctPeople,
  historyNames,
  nameGroups,
  personKey,
} from './history-crew'

import { proseCredits } from './history-prose-names'

type Profile = { id: string; name: string; image?: string }
type Parent = DefaultTreeAdapterTypes.ParentNode

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[character]!
  })
const escapePattern = (name: string) =>
  name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function namesPattern(names: Iterable<string>) {
  const matches = [...new Set(names)]
    .sort((a, b) => b.length - a.length)
    .map(escapePattern)
    .join('|')
  return new RegExp(
    `(?<![\\p{Script=Latin}\\p{Script=Cyrillic}0-9_])(?:${matches})(?![\\p{Script=Latin}\\p{Script=Cyrillic}0-9_])`,
    'gu',
  )
}
const prosePattern = namesPattern([
  ...[...historyNames].filter(
    (name) => !['Master', 'マスター', 'はや'].includes(name),
  ),
  ...proseCredits,
  'YM',
])
function proseNames(original: string) {
  const names = new Set<string>()
  function visit(parent: Parent) {
    for (const node of parent.childNodes) {
      if (node.nodeName === '#text' && 'value' in node) {
        for (const match of node.value.matchAll(prosePattern)) {
          const [name] = match
          if (explicitName(name, node.value, match.index)) names.add(name)
        }
      }
      if ('childNodes' in node && !['a', 'code'].includes(node.nodeName))
        visit(node)
    }
  }
  visit(parseFragment(original))
  return [...names]
}
const groups = new Map(nameGroups.map((group) => [personKey(group[0]), group]))
// Short names that also occur as ordinary words are matched only when the
// record already has that person as a credit.
const localized: Record<string, string[]> = {
  [personKey('KOTA-SAN')]: ['Kota', 'Кота', '코타'],
  てぃあ: ['Tia'],
  mugishino: ['무기'],
}

function explicitName(name: string, text: string, offset: number) {
  const before = text.slice(0, offset)
  const after = text.slice(offset + name.length)
  if (name === 'こた') return !before.endsWith('に') && !after.startsWith('ま')
  if (name === 'みか') return !before.endsWith('済')
  if (name === '瀬賀') return after.startsWith('・')
  if (name === 'あまつ') return after.startsWith('さん')
  if (name === 'はっくん' || name === 'はっと') return true
  if (name === '椛' || name === '柊')
    return after.startsWith('が') || after.startsWith('は')
  // Avoid highlighting fragments of Japanese words as short display names.
  if (
    name.length <= 3 &&
    /^[\p{Script=Hiragana}\p{Script=Han}]+$/u.test(name)
  ) {
    return (
      !/\p{Script=Hiragana}$/u.test(before) &&
      (!/^[\p{Script=Hiragana}\p{Script=Han}]/u.test(after) ||
        /^(?:さん|くん|について|による|が|は|も|を|と|の|へ|に|から)/u.test(
          after,
        )) &&
      !(name === 'はっ' && /^(?:くん|きり)/u.test(after))
    )
  }
  if (/^\p{Script=Katakana}+$/u.test(name))
    return (
      !/\p{Script=Katakana}$/u.test(before) &&
      !/^\p{Script=Katakana}/u.test(after)
    )
  return true
}

export function historyPeople(names: string[], profiles: Profile[] = []) {
  const credited = distinctPeople(
    names.filter((name) => !['→', '·', '21:00'].includes(name)),
  )
  const seen = new Set<string>()
  const byPerson = new Map(
    profiles.map((profile) => [personKey(profile.name), profile]),
  )

  function button(name: string, credit: string) {
    const key = personKey(credit)
    const profile = byPerson.get(key)
    const { image, initial, hue } = badge(credit)
    const first = !seen.has(key)
    seen.add(key)
    const src = profile?.image || image
    const icon = src
      ? `<img src="${escapeHtml(src)}" width="24" height="24" loading="lazy" alt="${escapeHtml(name)}" aria-hidden="true">`
      : `<span aria-hidden="true" class="history-initial" style="--hue:${hue}">${escapeHtml(initial)}</span>`
    return `<button type="button" data-person="${escapeHtml(credit)}" aria-haspopup="dialog"${
      profile
        ? ` data-person-profile="${escapeHtml(profile.id)}"${first ? ` id="profile-${escapeHtml(profile.id)}"` : ''}`
        : ''
    }>${icon}<span class="history-person-label">${escapeHtml(name)}</span></button>`
  }

  function html(value: string, rowPeople: string[] = [], original = '') {
    const spellings = new Map<string, string>()
    for (const name of distinctPeople([
      ...credited,
      ...rowPeople,
      ...proseNames(original),
    ])) {
      for (const spelling of [
        name,
        ...(groups.get(personKey(name)) ?? []),
        ...(localized[personKey(name)] ?? []),
      ]) {
        spellings.set(spelling, name)
      }
    }
    if (!spellings.size) return value
    const pattern = namesPattern(spellings.keys())
    const root = parseFragment(value)
    function mark(parent: Parent) {
      parent.childNodes = parent.childNodes.flatMap((node) => {
        if (node.nodeName === '#text' && 'value' in node) {
          let marked = ''
          let end = 0
          let previousPerson = ''
          for (const match of node.value.matchAll(pattern)) {
            const [spelling] = match
            if (
              ['こた', 'みか', '瀬賀'].includes(spelling) &&
              !explicitName(spelling, node.value, match.index)
            )
              continue
            const credit = spellings.get(spelling)!
            const person = personKey(credit)
            const between = node.value.slice(end, match.index)
            const matchEnd = match.index + spelling.length
            if (
              previousPerson === person &&
              /^\s*[(（]\s*$/.test(between) &&
              /^\s*[)）]/.test(node.value.slice(matchEnd))
            )
              continue
            marked += escapeHtml(between) + button(spelling, credit)
            end = matchEnd
            previousPerson = person
          }
          if (!end) return [node]
          const fragment = parseFragment(
            marked + escapeHtml(node.value.slice(end)),
          )
          for (const child of fragment.childNodes) child.parentNode = parent
          return fragment.childNodes
        }
        if (
          'childNodes' in node &&
          !['a', 'button', 'code'].includes(node.nodeName)
        )
          mark(node)
        return [node]
      })
    }
    mark(root)
    return serialize(root)
  }

  return {
    html,
    plain(value: string, original = '') {
      return html(escapeHtml(value), [], escapeHtml(original))
    },
    remaining() {
      return credited
        .filter((name) => !seen.has(personKey(name)))
        .map((name) => button(name, name))
        .join(' ')
    },
  }
}
