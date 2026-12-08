import { health } from '#/routes/health.js'
import { events } from '#/routes/events.js'
import { externalEvents } from '#/routes/external-events.js'
import { users } from '#/routes/users.js'

export const router = {
  plugin: {
    name: 'router',
    register: (server, _options) => {
      server.route([health, events, externalEvents].concat(users))
    }
  }
}
