import { EVENT } from '#/constants/event-types.js'
import { getCollection } from '#/storage/index.js'

export const purgeEventRecords = async (event) => {
  await getCollection(EVENT).deleteMany({
    partitionKey: event.partitionKey.trim()
  })
}
