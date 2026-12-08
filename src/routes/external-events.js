import { getExternalEvents } from '#/repos/external-events.js'
import {
  externalEventsQuerySchema,
  externalEventsResponseSchema
} from '#/schemas/external-events.js'
import { scopes } from '#/constants/auth.js'
import { createLogger } from '#/common/helpers/logging/logger.js'

const logger = createLogger()

const failAction = (_request, h, err) => {
  logger.error(err, 'External events validation failed')

  return h
    .response({ errors: err.details.map((e) => e.message) })
    .code(400)
    .takeover()
}

export const externalEvents = {
  method: 'GET',
  path: '/external-events',
  options: {
    auth: { scope: [scopes.admin] },
    validate: {
      query: externalEventsQuerySchema,
      failAction
    },
    response: {
      schema: externalEventsResponseSchema,
      failAction
    },
    handler: async (request, h) => {
      const { queryType, fromDate, toDate, pks } = request.query

      const rows = await getExternalEvents(queryType, pks, fromDate, toDate)

      return h.response({ results: rows }).code(200)
    }
  }
}
