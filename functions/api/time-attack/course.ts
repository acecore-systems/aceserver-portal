import { isTimeAttackCourseId } from '../../../src/data/time-attack-id.ts'
import {
  readCourseDetail,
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
  const id = new URL(request.url).searchParams.get('id')
  if (id === null || !isTimeAttackCourseId(id))
    return timeAttackJson({ error: 'invalid_request' }, 400)
  try {
    const detail = await readCourseDetail(env.SEARCH_RATE_LIMIT_DB, id)
    if (!detail) return timeAttackJson({ error: 'not_found' }, 404)
    return timeAttackJson(detail, 200, TIME_ATTACK_READ_HEADERS)
  } catch {
    return timeAttackJson({ error: 'unavailable' }, 503)
  }
}
