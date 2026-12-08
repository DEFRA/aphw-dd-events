import { WARNING } from '#/constants/categories.js'
import { WARNING_EVENT } from '#/constants/event-types.js'
import { getCollection } from '#/storage/index.js'
import { createIfNotExists } from './create-if-not-exists.js'
import { createRow } from './create-row.js'
import { getWarningType } from './get-warning-type.js'

export const saveWarningEvent = async (event) => {
  const entity = createRow(getWarningType(event.type), event.id, WARNING, event)

  await createIfNotExists(getCollection(WARNING_EVENT), entity)
}
