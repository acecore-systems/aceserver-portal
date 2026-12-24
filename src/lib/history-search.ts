import { chapters } from '../data/history-chapters.ts'
import { isLocale, localizePath } from '../i18n/config.ts'

export function historySearchEntries(locale: string) {
  if (!isLocale(locale)) return []
  const path = localizePath(locale, '/contributors/')
  return chapters.flatMap(({ headline, date, type, text }) => {
    if (!headline) return []
    return [
      {
        title: headline[locale],
        excerpt: date + ' · ' + text[locale].slice(0, 160),
        url: path + '#chapter-' + date + '-' + type,
      },
    ]
  })
}
