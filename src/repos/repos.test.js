import { connectTestDb, clearTestDb } from '#/test-helpers/db.js'
import { saveEvent } from '#/inbound/handle-event/event.js'
import { getEvents } from '#/repos/events.js'
import { getExternalEvents } from '#/repos/external-events.js'
import {
  constructSearchFilter,
  constructDogFilter,
  constructDateFilter
} from '#/repos/external-events-query-builder.js'
import { addUser, getPseudonyms, removeUser } from '#/repos/pseudonyms.js'
import { getCollection } from '#/storage/index.js'
import { DuplicateResourceError } from '#/errors/duplicate-resource-error.js'
import { ResourceNotFoundError } from '#/errors/resource-not-found-error.js'
import { EVENT, EXTERNAL_EVENT } from '#/constants/event-types.js'

const callingUser = { username: 'admin@test.com', displayname: 'Admin' }

describe('repos', () => {
  let client
  let db

  beforeAll(async () => {
    ;({ client, db } = await connectTestDb())
  })

  afterAll(async () => {
    await client.close()
  })

  beforeEach(async () => {
    await clearTestDb(db)
  })

  describe('external events query builder', () => {
    test('dog filter uppercases key and omits empty bounds', () => {
      expect(constructDogFilter('ed1', '', null)).toEqual({
        partitionKey: 'dog_ED1'
      })
    })

    test('date filter applies bounds', () => {
      expect(constructDateFilter('', '2024-01-01', '2024-02-01')).toEqual({
        partitionKey: 'date',
        rowKey: { $gt: '2024-01-01', $lt: '2024-02-01' }
      })
    })

    test('search filter builds an upper bound with the last character incremented', () => {
      expect(constructSearchFilter(['Smith'], '', '')).toEqual({
        partitionKey: 'search',
        $or: [{ rowKey: { $gte: 'smith|', $lt: 'smith}' } }]
      })
    })
  })

  describe('events', () => {
    test('saveEvent is idempotent and getEvents maps pseudonyms', async () => {
      await addUser(
        { username: 'dev@test.com', pseudonym: 'Dev One' },
        callingUser
      )

      const event = {
        id: '3d8e44f5-8f38-497c-844f-825c3d7ff13d',
        partitionKey: 'ED300000',
        type: 'uk.gov.defra.ddi.event.activity',
        subject: 'DDI Activity',
        time: new Date('2024-07-23T08:39:05.824Z'),
        data: {
          message: JSON.stringify({
            operation: 'activity',
            actioningUser: { username: 'dev@test.com', displayname: 'Dev' }
          })
        }
      }

      await saveEvent(event)
      await saveEvent(event)

      expect(
        await getCollection(EVENT).countDocuments({ partitionKey: 'ED300000' })
      ).toBe(1)

      const result = await getEvents(['ED300000'])
      expect(result).toHaveLength(1)
      expect(result[0].actioningUser).toEqual({ displayname: 'Dev One' })
      expect(result[0].subject).toBe('DDI Activity')
    })

    test('getEvents returns nothing for unknown key', async () => {
      expect(await getEvents(['nope'])).toEqual([])
    })
  })

  describe('external events', () => {
    const insert = (partitionKey, rowKey) =>
      getCollection(EXTERNAL_EVENT).insertOne({
        partitionKey,
        rowKey,
        type: 'uk.gov.defra.ddi.event.external',
        time: '2024-01-01T00:00:00.000Z',
        data: JSON.stringify({
          message: JSON.stringify({
            actioningUser: { username: 'u@test.com' },
            details: {}
          })
        })
      })

    test('queries by dog and by search range', async () => {
      await insert('dog_ED1', '2024-01-01|a')
      await insert('dog_ED2', '2024-01-01|b')
      await insert('search', 'smith|2024-01-01|c')
      await insert('search', 'jones|2024-01-01|d')

      const dog = await getExternalEvents('dog', 'ed1', '', '')
      expect(dog).toHaveLength(1)
      expect(dog[0]).toMatchObject({
        username: 'u@test.com',
        partitionKey: 'dog_ED1'
      })
      expect(dog[0].actioningUser).toBeUndefined()

      const search = await getExternalEvents('search', 'Smith', '', '')
      expect(search.map((r) => r.rowKey)).toEqual(['smith|2024-01-01|c'])
    })

    test('rejects unknown query types, including prototype keys', async () => {
      await expect(getExternalEvents('constructor', 'x')).rejects.toThrow(
        'Not implemented'
      )
    })
  })

  describe('pseudonyms', () => {
    test('adds, rejects duplicates case-insensitively, audits and removes', async () => {
      await addUser({ username: 'a@test.com', pseudonym: 'Alpha' }, callingUser)

      await expect(
        addUser({ username: 'A@TEST.com', pseudonym: 'Beta' }, callingUser)
      ).rejects.toBeInstanceOf(DuplicateResourceError)
      await expect(
        addUser({ username: 'b@test.com', pseudonym: 'ALPHA' }, callingUser)
      ).rejects.toBeInstanceOf(DuplicateResourceError)

      expect(await getPseudonyms()).toHaveLength(1)
      expect(
        await getCollection(EVENT).countDocuments({
          partitionKey: 'uk.gov.defra.ddi.admin.pseudonym'
        })
      ).toBe(1)

      await removeUser('a@test.com', callingUser)
      expect(await getPseudonyms()).toHaveLength(0)
      await expect(
        removeUser('a@test.com', callingUser)
      ).rejects.toBeInstanceOf(ResourceNotFoundError)
    })

    test('requires a valid calling user for auditing', async () => {
      await expect(
        addUser({ username: 'a@test.com', pseudonym: 'Alpha' }, {})
      ).rejects.toThrow('Username and displayname are required')
    })
  })
})
