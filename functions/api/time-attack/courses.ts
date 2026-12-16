import {
  readCourseList,
  timeAttackEnabled,
  timeAttackJson,
  TIME_ATTACK_READ_HEADERS,
  type TimeAttackEnv,
} from '../../_lib/time-attack.ts'

export const onRequest: PagesFunction<TimeAttackEnv> = async ({
  request,
  env,
}) => {
  if (request.method !== 'GET')
    return timeAttackJson({ error: 'method' }, 405, { Allow: 'GET' })
  if (!timeAttackEnabled(env)) return timeAttackJson({ error: 'disabled' }, 503)
  try {
    return timeAttackJson(
      await readCourseList(env.SEARCH_RATE_LIMIT_DB),
      200,
      TIME_ATTACK_READ_HEADERS,
    )
  } catch {
    return timeAttackJson({ error: 'unavailable' }, 503)
  }
}
