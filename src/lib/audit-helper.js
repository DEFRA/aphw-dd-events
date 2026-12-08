import { v4 as uuidv4 } from 'uuid'
import { PSEUDONYM } from '#/constants/entity-names.js'
import { ADMIN_EVENT_PREFIX } from '#/constants/event-prefixes.js'
import { saveEvent } from '#/inbound/handle-event/event.js'
import { isUserValid } from '#/auth/get-user.js'

export const auditAdd = async (entityName, details, callingUser) => {
  const event = constructEventForAdd(entityName, details, callingUser)
  await saveEvent(event)
}

export const auditRemove = async (entityName, details, callingUser) => {
  const event = constructEventForRemove(entityName, details, callingUser)
  await saveEvent(event)
}

const constructEventForAdd = (entityName, details, callingUser) => {
  validateUserAndEntity(callingUser, entityName)

  return {
    id: uuidv4(),
    time: new Date(),
    partitionKey: `${ADMIN_EVENT_PREFIX}${entityName}`,
    subject: 'DDI Admin Add Pseudonym',
    data: {
      message: {
        actioningUser: callingUser,
        operation: 'add pseudonym',
        added: {
          username: details.username,
          pseudonym: details.pseudonym
        }
      }
    }
  }
}

const constructEventForRemove = (entityName, details, callingUser) => {
  validateUserAndEntity(callingUser, entityName)

  return {
    id: uuidv4(),
    time: new Date(),
    partitionKey: `${ADMIN_EVENT_PREFIX}${entityName}`,
    subject: 'DDI Admin Remove Pseudonym',
    data: {
      message: {
        actioningUser: callingUser,
        operation: 'remove pseudonym',
        removed: {
          username: details.username
        }
      }
    }
  }
}

const validateUserAndEntity = (user, entityName) => {
  if (!isUserValid(user)) {
    throw new Error(
      `Username and displayname are required for auditing event of entity ${entityName}`
    )
  }

  if (entityName !== PSEUDONYM) {
    throw new Error(`Invalid entity (${entityName}) for admin auditing`)
  }
}
