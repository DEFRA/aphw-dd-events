import { v4 as uuidv4 } from 'uuid'
import { getPseudonymCollection } from '#/storage/index.js'
import { DuplicateResourceError } from '#/errors/duplicate-resource-error.js'
import { ResourceNotFoundError } from '#/errors/resource-not-found-error.js'
import { auditAdd, auditRemove } from '#/lib/audit-helper.js'
import { PSEUDONYM } from '#/constants/entity-names.js'

const DUPLICATE_KEY_ERROR = 11000

/**
 * @typedef {{
 *  pseudonym: string,
 *  rowKey: string,
 *  username: string
 *  }} MappedEntity
 */

const sortBy = (key, ascending) => (a, b) => {
  const order = ascending ? [1, -1] : [-1, 1]

  if (a[key] > b[key]) {
    return order[0]
  }
  if (a[key] < b[key]) {
    return order[1]
  }

  return 0
}

export const sortByTimestamp = (ascending = true) => {
  return sortBy('timestamp', ascending)
}

export const sortByUsername = (ascending = true) => {
  return sortBy('username', ascending)
}

/**
 * @returns {Promise<MappedEntity[]>}
 */
export const getPseudonyms = async () => {
  const entities = await getPseudonymCollection()
    .find({ partitionKey: PSEUDONYM })
    .sort({ rowKey: 1 })
    .toArray()

  return entities.map(mapEntityAsJson).sort(sortByTimestamp(false))
}

export const getPseudonymsAsMap = async () => {
  const results = await getPseudonyms()
  const resultMap = new Map()

  for (const mappedEntity of results) {
    resultMap.set(mappedEntity.username.toLowerCase(), mappedEntity.pseudonym)
  }

  return resultMap
}

const mapEntityAsJson = (entity) => {
  const { username, pseudonym, timestamp } = JSON.parse(entity.data)

  return {
    timestamp,
    username,
    pseudonym,
    rowKey: entity.rowKey
  }
}

/**
 * @param {{username: string; pseudonym: string}} user
 */
const createRow = (user) => {
  return {
    partitionKey: PSEUDONYM,
    rowKey: uuidv4(),
    data: JSON.stringify(user),
    createdAt: new Date()
  }
}

/**
 * @param {string} username
 * @returns {Promise<undefined|MappedEntity>}
 */
export const findUserByUsername = async (username) => {
  const results = await getPseudonyms()

  return results.find((result) => {
    return username.toLowerCase() === result.username.toLowerCase()
  })
}

export const addUserPreflightCheck = async (payload) => {
  const results = await getPseudonyms()
  const errors = []

  results.forEach((result) => {
    if (payload.username.toLowerCase() === result.username.toLowerCase()) {
      errors.push(`Resource already found with username ${result.username}.`)
    }
    if (payload.pseudonym.toLowerCase() === result.pseudonym.toLowerCase()) {
      errors.push(`Resource already found with pseudonym ${result.pseudonym}.`)
    }
  })

  if (errors.length) {
    throw new DuplicateResourceError(errors.join(' '))
  }
}

/**
 * @param {{username: string; pseudonym: string}} payload
 * @param callingUser
 * @returns {Promise<MappedEntity>}
 */
export const addUser = async (payload, callingUser) => {
  await addUserPreflightCheck(payload)
  const entity = createRow({
    username: payload.username,
    pseudonym: payload.pseudonym
  })

  try {
    await getPseudonymCollection().insertOne(entity)
  } catch (err) {
    if (err.code === DUPLICATE_KEY_ERROR) {
      throw new DuplicateResourceError(
        `Resource already found with row key ${entity.rowKey}.`
      )
    }
    throw err
  }

  await auditAdd(PSEUDONYM, payload, callingUser)

  return mapEntityAsJson(entity)
}

export const removeUser = async (username, callingUser) => {
  const foundUser = await findUserByUsername(username)

  if (foundUser === undefined) {
    throw new ResourceNotFoundError(
      `Resource not found with username ${username}`
    )
  }

  await getPseudonymCollection().deleteOne({
    partitionKey: PSEUDONYM,
    rowKey: foundUser.rowKey
  })
  await auditRemove(PSEUDONYM, foundUser, callingUser)
}
