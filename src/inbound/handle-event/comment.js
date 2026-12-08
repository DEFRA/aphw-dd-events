import { COMMENT_EVENT } from '#/constants/event-types.js'
import { getCollection } from '#/storage/index.js'
import { createRow } from './create-row.js'
import { createIfNotExists } from './create-if-not-exists.js'

export const saveComment = async (event) => {
  const entity = createRow(event.id, event.id, COMMENT_EVENT, event)

  await createIfNotExists(getCollection(COMMENT_EVENT), entity)
}
