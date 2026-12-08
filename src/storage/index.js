import { config } from '#/config.js'
import {
  EVENT,
  COMMENT_EVENT,
  WARNING_EVENT,
  EXTERNAL_EVENT
} from '#/constants/event-types.js'

let database

const collectionNames = () => config.get('mongo.collections')

export const setDatabase = (db) => {
  database = db
}

export const getDatabase = () => {
  if (!database) {
    throw new Error('Database has not been initialised')
  }
  return database
}

export const getCollection = (eventType) => {
  const names = collectionNames()

  switch (eventType) {
    case EVENT:
      return getDatabase().collection(names.events)
    case COMMENT_EVENT:
      return getDatabase().collection(names.comments)
    case WARNING_EVENT:
      return getDatabase().collection(names.warnings)
    case EXTERNAL_EVENT:
      return getDatabase().collection(names.externalEvents)
    default:
      throw new Error(`Unknown event type: ${eventType}`)
  }
}

export const getPseudonymCollection = () => {
  return getDatabase().collection(collectionNames().pseudonyms)
}

export const createStorageIndexes = async (db) => {
  const names = Object.values(collectionNames())

  // Replaces the PartitionKey/RowKey uniqueness enforced by Azure Table Storage
  await Promise.all(
    names.map((name) =>
      db
        .collection(name)
        .createIndex({ partitionKey: 1, rowKey: 1 }, { unique: true })
    )
  )
}
