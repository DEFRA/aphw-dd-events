import { v4 as uuidv4 } from 'uuid'
import { createRowWithoutExtraTimestamp } from './create-row.js'
import { EXTERNAL_EVENT } from '#/constants/event-types.js'

const getTimeString = () => {
  return new Date().toISOString()
}

export const createUserEntity = (username, event) => {
  return createRowWithoutExtraTimestamp(
    `user_${username}`,
    `${getTimeString()}|${uuidv4()}`,
    EXTERNAL_EVENT,
    event
  )
}

export const createDogEntity = (pk, event) => {
  return createRowWithoutExtraTimestamp(
    `dog_${pk}`,
    `${getTimeString()}|${uuidv4()}`,
    EXTERNAL_EVENT,
    event
  )
}

export const createOwnerEntity = (pk, event) => {
  return createRowWithoutExtraTimestamp(
    `owner_${pk}`,
    `${getTimeString()}|${uuidv4()}`,
    EXTERNAL_EVENT,
    event
  )
}

export const createDateEntity = (event) => {
  return createRowWithoutExtraTimestamp(
    'date',
    `${getTimeString()}|${uuidv4()}`,
    EXTERNAL_EVENT,
    event
  )
}

export const createSearchEntity = (term, event) => {
  return createRowWithoutExtraTimestamp(
    'search',
    `${term.toLowerCase()}|${getTimeString()}|${uuidv4()}`,
    EXTERNAL_EVENT,
    event
  )
}

export const createLoginEntity = (event) => {
  return createRowWithoutExtraTimestamp(
    'login',
    `${getTimeString()}|${uuidv4()}`,
    EXTERNAL_EVENT,
    event
  )
}

export const createDogEntitiesFromOwner = (event) => {
  const payload = JSON.parse(event.data?.message)
  const { details } = payload
  const { dogIndexNumbers, pk } = details
  return dogIndexNumbers.map((dogIndex) => {
    const dogViewEvent = { ...event }
    dogViewEvent.type = dogViewEvent.type.replace('.view.owner', '.view.dog')
    dogViewEvent.data.message = JSON.stringify({
      actioningUser: payload.actioningUser,
      details: { pk: dogIndex, source: `view-owner-${pk}` }
    })
    return createDogEntity(dogIndex, dogViewEvent)
  })
}

export const createSearchEntities = (event) => {
  const payload = JSON.parse(event.data?.message)
  const { details, actioningUser } = payload
  const entitiesList = details?.searchTerms.split(' ').map((term) => {
    return createSearchEntity(term, event)
  })
  entitiesList.push(createUserEntity(actioningUser?.username, event))
  entitiesList.push(createDateEntity(event))
  return entitiesList
}

export const getUsername = (event) => {
  const payload = JSON.parse(event.data?.message)
  const { actioningUser } = payload
  return actioningUser?.username
}
