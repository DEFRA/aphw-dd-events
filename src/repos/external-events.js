import { EXTERNAL_EVENT } from '#/constants/event-types.js'
import { getCollection } from '#/storage/index.js'
import {
  constructSearchFilter,
  constructDateFilter,
  constructDogFilter,
  constructOwnerFilter,
  constructUserFilter,
  constructLoginFilter
} from './external-events-query-builder.js'

const filterBuilders = {
  date: constructDateFilter,
  dog: constructDogFilter,
  owner: constructOwnerFilter,
  user: constructUserFilter,
  login: constructLoginFilter
}

const buildFilter = (queryType, pks, fromDate, toDate) => {
  if (queryType === 'search') {
    return constructSearchFilter(pks.split(','), fromDate, toDate)
  }

  if (!Object.hasOwn(filterBuilders, queryType)) {
    throw new Error('Not implemented')
  }
  return filterBuilders[queryType](pks, fromDate, toDate)
}

export const getExternalEvents = async (queryType, pks, fromDate, toDate) => {
  const filter = buildFilter(queryType, pks, fromDate, toDate)

  const entities = await getCollection(EXTERNAL_EVENT)
    .find(filter)
    .sort({ partitionKey: 1, rowKey: 1 })
    .toArray()

  return entities.map(mapEntity)
}

const mapEntity = (entity) => {
  const data = JSON.parse(entity.data)
  const message = JSON.parse(data.message)
  const username = message.actioningUser?.username

  delete message.actioningUser

  message.username = username
  message.timestamp = entity.time
  message.type = entity.type
  message.rowKey = entity.rowKey
  message.partitionKey = entity.partitionKey

  return message
}
