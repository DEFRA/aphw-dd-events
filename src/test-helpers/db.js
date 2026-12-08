import { MongoClient } from 'mongodb'
import { setDatabase, createStorageIndexes } from '#/storage/index.js'

export const connectTestDb = async () => {
  const client = await MongoClient.connect(process.env.MONGO_URI, {
    ignoreUndefined: true
  })
  const db = client.db('aphw-dd-events-test')
  await createStorageIndexes(db)
  setDatabase(db)
  return { client, db }
}

export const clearTestDb = async (db) => {
  const collections = await db.collections()
  await Promise.all(collections.map((c) => c.deleteMany({})))
}
