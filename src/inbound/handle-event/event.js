import { EVENT } from '#/constants/event-types.js'
import { getCollection } from '#/storage/index.js'
import { createRow } from './create-row.js'
import { createIfNotExists } from './create-if-not-exists.js'

/**
 * @param {import('./create-row.js').ValidEvent} event
 * @returns {Promise<void>}
 */
export const saveEvent = async (event) => {
  const entity = createRow(
    event.partitionKey ?? event.id,
    event.id,
    EVENT,
    event
  )

  await createIfNotExists(getCollection(EVENT), entity)
}
