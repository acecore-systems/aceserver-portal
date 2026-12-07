export const pendingTranslationManifest = 'src/i18n/pending-translations.json'
export const fixedTranslationModule = 'src/i18n/translations.ts'

export function fixedSourceText(sources: Record<string, string>): string {
  return Object.entries(sources)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([path, text]) => path + '\n' + text.replace(/\r\n?/gu, '\n'))
    .join('\n')
}
