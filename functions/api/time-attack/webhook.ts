import {
  handleTimeAttackWebhook,
  timeAttackJson,
  type TimeAttackEnv,
} from '../../_lib/time-attack.ts'

export const onRequest: PagesFunction<TimeAttackEnv> = async ({
  request,
  env,
}) => {
  // Server-to-server push from race_timer, so there is no Origin check.
  if (request.method !== 'POST')
    return timeAttackJson({ ok: false, error: 'method' }, 405, {
      Allow: 'POST',
    })
  return handleTimeAttackWebhook(request, env)
}
