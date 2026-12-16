// タイムアタックのコース ID（プラグインのコース名）。docs/time-attack.md「コースの識別」を正本とする。
// CMS スキーマ、Webhook、読み取り API、ページで同じ規則を共有する。
export const TIME_ATTACK_COURSE_ID_PATTERN =
  /^[A-Za-z0-9_\-\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々ー]{1,32}$/u

export function isTimeAttackCourseId(value: unknown): value is string {
  return typeof value === 'string' && TIME_ATTACK_COURSE_ID_PATTERN.test(value)
}
