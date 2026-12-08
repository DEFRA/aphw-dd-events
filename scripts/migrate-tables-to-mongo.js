/**
 * One-off migration of the Azure Table Storage tables used by aphw-ddi-events into MongoDB.
 *
 * Idempotent: rows are upserted on { partitionKey, rowKey } using $setOnInsert so re-runs never overwrite
 * rows already present (including events written by the new service after cut-over).
 *
 * Usage:
 *   AZURE_STORAGE_CONNECTION_STRING=... npm run migrate:tables            (migrate)
 *   AZURE_STORAGE_CONNECTION_STRING=... npm run migrate:tables -- --dry-run (count only)
 *
 * Optional: AZURE_STORAGE_TABLE_<NAME> to override table names (EVENTS, EXTERNALEVENTS, COMMENTS, WARNINGS, PSEUDONYMS).
 */
import { TableClient } from '@azure/data-tables'
import { MongoClient } from 'mongodb'
import { config } from '#/config.js'

const BATCH_SIZE = 500
const dryRun = process.argv.includes('--dry-run')

const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING
if (!connectionString) {
  throw new Error('AZURE_STORAGE_CONNECTION_STRING is required')
}

const mappings = [
  {
    table: process.env.AZURE_STORAGE_TABLE_EVENTS ?? 'events',
    collection: config.get('mongo.collections.events')
  },
  {
    table: process.env.AZURE_STORAGE_TABLE_EXTERNALEVENTS ?? 'externalevents',
    collection: config.get('mongo.collections.externalEvents')
  },
  {
    table: process.env.AZURE_STORAGE_TABLE_COMMENTS ?? 'comments',
    collection: config.get('mongo.collections.comments')
  },
  {
    table: process.env.AZURE_STORAGE_TABLE_WARNINGS ?? 'warnings',
    collection: config.get('mongo.collections.warnings')
  },
  {
    table: process.env.AZURE_STORAGE_TABLE_PSEUDONYMS ?? 'pseudonyms',
    collection: config.get('mongo.collections.pseudonyms')
  }
]

const AZURE_METADATA_KEYS = new Set([
  'etag',
  'timestamp',
  'odata.metadata',
  'odata.type',
  'odata.id',
  'odata.etag',
  'odata.editLink'
])

const toDocument = (entity) => {
  const doc = {}
  for (const [key, value] of Object.entries(entity)) {
    if (!AZURE_METADATA_KEYS.has(key) && value !== undefined) {
      doc[key] = value
    }
  }
  return doc
}

const flush = async (collection, batch) => {
  if (!batch.length) {
    return { inserted: 0 }
  }
  const result = await collection.bulkWrite(
    batch.map((doc) => ({
      updateOne: {
        filter: { partitionKey: doc.partitionKey, rowKey: doc.rowKey },
        update: { $setOnInsert: doc },
        upsert: true
      }
    })),
    { ordered: false }
  )
  return { inserted: result.upsertedCount }
}

const migrateTable = async (db, { table, collection: collectionName }) => {
  const client = TableClient.fromConnectionString(connectionString, table)
  const collection = db.collection(collectionName)

  let source = 0
  let inserted = 0
  let batch = []

  for await (const entity of client.listEntities()) {
    source++
    if (dryRun) {
      continue
    }
    batch.push(toDocument(entity))
    if (batch.length >= BATCH_SIZE) {
      inserted += (await flush(collection, batch)).inserted
      batch = []
    }
  }
  inserted += (await flush(collection, batch)).inserted

  const target = await collection.countDocuments()
  console.log(
    `${table} -> ${collectionName}: source=${source} inserted=${inserted} alreadyPresent=${dryRun ? 'n/a' : source - inserted} targetTotal=${target}`
  )

  return { table, source, target }
}

const mongo = await MongoClient.connect(config.get('mongo.mongoUrl'), {
  ignoreUndefined: true
})

try {
  const db = mongo.db(config.get('mongo.databaseName'))
  console.log(
    dryRun
      ? 'Dry run: counting source rows only'
      : 'Migrating tables to MongoDB'
  )

  const results = []
  for (const mapping of mappings) {
    results.push(await migrateTable(db, mapping))
  }

  const mismatches = results.filter((r) => !dryRun && r.target < r.source)
  if (mismatches.length) {
    console.error(
      'Count reconciliation failed for:',
      mismatches.map((m) => m.table).join(', ')
    )
    process.exitCode = 1
  }
} finally {
  await mongo.close()
}
