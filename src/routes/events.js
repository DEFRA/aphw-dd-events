import { getEvents } from '#/repos/events.js'

export const events = {
  method: 'GET',
  path: '/events',
  handler: async (request, h) => {
    const pks = request.query.pks
    if (!pks || pks === '') {
      return h.response().code(400).takeover()
    }

    const result = await getEvents(pks.split(','))

    return h.response({ events: result }).code(200)
  }
}
