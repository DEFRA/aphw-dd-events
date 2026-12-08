import { createLogger } from '#/common/helpers/logging/logger.js'

const logger = createLogger()

export const createIfNotExists = async (collection, entity) => {
  const { partitionKey, rowKey } = entity

  const result = await collection.updateOne(
    { partitionKey, rowKey },
    { $setOnInsert: { ...entity, createdAt: new Date() } },
    { upsert: true }
  )

  if (result.upsertedCount === 0) {
    logger.info({ partitionKey, rowKey }, 'Event already exists, skipping')
  }
}
