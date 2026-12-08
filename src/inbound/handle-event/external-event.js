import { EXTERNAL_EVENT } from '#/constants/event-types.js'
import { getCollection } from '#/storage/index.js'
import { createIfNotExists } from './create-if-not-exists.js'
import {
  createDateEntity,
  createDogEntity,
  createOwnerEntity,
  createSearchEntities,
  createUserEntity,
  getUsername,
  createDogEntitiesFromOwner,
  createLoginEntity
} from './external-event-builder.js'

export const saveExternalEvent = async (eventWithPk) => {
  const origPk = eventWithPk.partitionKey
  const event = { ...eventWithPk }
  delete event.partitionKey

  const collection = getCollection(EXTERNAL_EVENT)

  if (
    event.type?.endsWith('.external.view.owner') ||
    event.type?.endsWith('.external.view.owner.activity')
  ) {
    await createIfNotExists(
      collection,
      createUserEntity(getUsername(event), event)
    )

    await createIfNotExists(collection, createOwnerEntity(origPk, event))

    await createIfNotExists(collection, createDateEntity(event))

    if (event.type?.endsWith('.external.view.owner')) {
      const entities = createDogEntitiesFromOwner(event)
      for (const entity of entities) {
        await createIfNotExists(collection, entity)
      }
    }
  } else if (
    event.type?.endsWith('.external.view.dog') ||
    event.type?.endsWith('.external.view.dog.activity') ||
    event.type?.endsWith('.external.view.dog.download')
  ) {
    await createIfNotExists(
      collection,
      createUserEntity(getUsername(event), event)
    )

    await createIfNotExists(collection, createDogEntity(origPk, event))

    await createIfNotExists(collection, createDateEntity(event))
  } else if (event.type?.endsWith('.external.search')) {
    const entities = createSearchEntities(event)

    for (const entity of entities) {
      await createIfNotExists(collection, entity)
    }
  } else if (event.type?.endsWith('.external.login')) {
    await createIfNotExists(collection, createLoginEntity(event))
  }
}
