import { EVENT } from '#/constants/event-types.js'
import { getCollection } from '#/storage/index.js'
import { getPseudonymsAsMap } from './pseudonyms.js'
import { systemPseudonyms } from '#/constants/system-pseudonyms.js'

export const getEvents = async (pks) => {
  const pseudonyms = await getPseudonymsAsMap()
  const collection = getCollection(EVENT)

  const results = []
  for (const pk of pks) {
    const entities = await collection
      .find({ partitionKey: pk.trim() })
      .sort({ rowKey: 1 })
      .toArray()

    for (const entity of entities) {
      results.push(mapEntity(entity, pseudonyms))
    }
  }

  return results
}

export const changeUsernameToPseudonym = (username, pseudonyms) => {
  return (
    pseudonyms.get(username.toLowerCase()) ??
    systemPseudonyms[username] ??
    'Index user'
  )
}

const mapEntity = (entity, pseudonyms) => {
  const data = JSON.parse(entity.data)
  const message = JSON.parse(data.message)
  const username = message.username ?? message.actioningUser?.username

  if (message.username) {
    delete message.username
  }

  message.actioningUser = {
    displayname: changeUsernameToPseudonym(username, pseudonyms)
  }
  message.timestamp = entity.time
  message.type = entity.type
  message.rowKey = entity.rowKey
  message.subject = entity.subject

  return message
}
