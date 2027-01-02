export const PROMPT_LIMIT = 1200
export const EXAMPLE_SKIN_URL = '/skin-maker/example-classic.png'

// Returns the next textarea value, or undefined when nothing should change.
export function insertPromptExample(
  current: string,
  example: string,
  examples: readonly string[],
): string | undefined {
  if (!current.trim() || examples.includes(current)) return example
  const next = `${current}\n${example}`
  return next.length <= PROMPT_LIMIT ? next : undefined
}
